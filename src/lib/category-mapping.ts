import type Database from "better-sqlite3";
import { categorizeTransaction } from "./categorize";
import { categoryFallback, listCategoryRules } from "./category-rules";
import { manageCategoryRule } from "./manage-category-rules";
import type { Mode, TransactionKind } from "./types";

export type MappingTransaction = {
  id: string;
  description: string;
  amount: number;
  kind: TransactionKind;
  date: string;
  category: string;
  accountId: string | null;
  source: string;
  userCategorized: boolean;
};

function asMode(mode: string | undefined): Mode {
  if (!mode || mode === "personal") return "personal";
  if (mode === "demo") return "demo";
  throw new Error("Modo inválido. Use personal ou demo.");
}

export function listCategories(database: Database.Database, mode?: string) {
  const current = asMode(mode);
  return database
    .prepare(
      `SELECT id, name, taxonomy_key AS taxonomyKey
       FROM categories WHERE mode=? ORDER BY sort_order, name`,
    )
    .all(current) as Array<{
    id: string;
    name: string;
    taxonomyKey: string | null;
  }>;
}

export function listRules(database: Database.Database, mode?: string) {
  return listCategoryRules(database, asMode(mode));
}

export function listTransactions(
  database: Database.Database,
  options: {
    mode?: string;
    limit?: number;
    query?: string;
    uncategorizedOnly?: boolean;
  } = {},
) {
  const current = asMode(options.mode);
  const limit = Math.min(Math.max(options.limit ?? 100, 1), 500);
  const query = options.query?.trim() ?? "";
  const uncategorized = options.uncategorizedOnly ? 1 : 0;
  const rows = database
    .prepare(
      `SELECT id, description, amount, kind, date, category,
              account_id AS accountId, source,
              user_categorized AS userCategorized
       FROM transactions
       WHERE mode=?
         AND (? = '' OR description LIKE '%' || ? || '%')
         AND (
           ? = 0
           OR category='Sem categoria'
           OR category=''
           OR category IS NULL
         )
       ORDER BY date DESC, rowid DESC
       LIMIT ?`,
    )
    .all(current, query, query, uncategorized, limit) as Array<
    Omit<MappingTransaction, "userCategorized"> & { userCategorized: number }
  >;
  return rows.map((row) => ({
    ...row,
    userCategorized: Boolean(row.userCategorized),
  }));
}

export function listUncategorizedTransactions(
  database: Database.Database,
  options: { mode?: string; limit?: number } = {},
) {
  const current = asMode(options.mode);
  const limit = Math.min(Math.max(options.limit ?? 100, 1), 500);
  const rows = database
    .prepare(
      `SELECT id, description, amount, kind, date, category,
              account_id AS accountId, source,
              user_categorized AS userCategorized
       FROM transactions
       WHERE mode=? AND (category='Sem categoria' OR category='' OR category IS NULL)
       ORDER BY date DESC, rowid DESC
       LIMIT ?`,
    )
    .all(current, limit) as Array<
    Omit<MappingTransaction, "userCategorized"> & { userCategorized: number }
  >;
  return rows.map((row) => ({
    ...row,
    userCategorized: Boolean(row.userCategorized),
  }));
}

export function applyCategoryRules(database: Database.Database, mode?: string) {
  const current = asMode(mode);
  const rules = listCategoryRules(database, current);
  const fallback = categoryFallback(database, current);
  const pending = database
    .prepare(
      `SELECT id, description, kind, category
       FROM transactions
       WHERE mode=? AND user_categorized=0
         AND (category='Sem categoria' OR category='' OR category IS NULL)`,
    )
    .all(current) as Array<{
    id: string;
    description: string;
    kind: TransactionKind;
    category: string;
  }>;
  const update = database.prepare(
    "UPDATE transactions SET category=? WHERE id=? AND mode=? AND user_categorized=0",
  );
  let updated = 0;
  database.transaction(() => {
    for (const row of pending) {
      const classified = categorizeTransaction(
        { description: row.description, kind: row.kind },
        rules,
        fallback,
      );
      if (classified.category === (row.category || "Sem categoria")) continue;
      update.run(classified.category, row.id, current);
      updated++;
    }
  })();
  return { examined: pending.length, updated };
}

export function setTransactionCategory(
  database: Database.Database,
  input: { id: string; category: string; mode?: string },
) {
  const current = asMode(input.mode);
  const category = input.category.trim();
  if (!input.id) throw new Error("Informe o lançamento.");
  if (!category) throw new Error("Informe a categoria.");
  const exists = database
    .prepare("SELECT 1 FROM categories WHERE mode=? AND name=?")
    .get(current, category);
  if (!exists) throw new Error("Categoria inválida.");
  const row = database
    .prepare("SELECT id, kind FROM transactions WHERE id=? AND mode=?")
    .get(input.id, current) as
    { id: string; kind: TransactionKind } | undefined;
  if (!row) throw new Error("Lançamento não encontrado.");
  database
    .prepare(
      "UPDATE transactions SET category=?, user_categorized=1 WHERE id=? AND mode=?",
    )
    .run(category, input.id, current);
  return { ok: true, id: input.id, category };
}

export function createMappingRule(
  database: Database.Database,
  input: {
    match: string;
    category: string;
    operator?: "contains" | "equals";
    priority?: number;
    mode?: string;
  },
) {
  const current = asMode(input.mode);
  const category = database
    .prepare("SELECT id FROM categories WHERE mode=? AND name=?")
    .get(current, input.category.trim()) as { id: string } | undefined;
  if (!category) throw new Error("Categoria inválida.");
  const created = manageCategoryRule(database, current, "POST", {
    categoryId: category.id,
    match: input.match,
    operator: input.operator || "contains",
    priority: input.priority ?? 100,
    active: true,
  });
  const applied = applyCategoryRules(database, current);
  return { ...created, applied };
}
