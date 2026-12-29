import { randomUUID } from "node:crypto";
import type Database from "better-sqlite3";
import {
  categorizeTransaction,
  categoryImages,
  cleanTransactionDescription,
  defaultCategorySeed,
  isProLaboreCategory,
} from "./categorize";
import { categoryFallback, listCategoryRules } from "./category-rules";
import type { Mode, TransactionKind } from "./types";

export type ClaraWriteAuth = {
  ok: false;
  needsAuthorization: true;
  summary: string;
  hint: string;
};

function asMode(mode: string | undefined): Mode {
  if (!mode || mode === "personal") return "personal";
  if (mode === "demo") return "demo";
  throw new Error("Modo inválido. Use personal ou demo.");
}

function assertDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw new Error("Informe a data no formato AAAA-MM-DD.");
  if (
    Number.isNaN(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 10) !== value
  )
    throw new Error("Data inválida.");
}

function assertAmount(amount: number) {
  if (!Number.isInteger(amount) || amount <= 0 || amount > 100_000_000_000)
    throw new Error("Informe o valor em centavos.");
}

function assertKind(kind: string): TransactionKind {
  if (kind === "income" || kind === "expense" || kind === "transfer")
    return kind;
  throw new Error("Tipo inválido.");
}

export function claraAuthorizationRequired(summary: string): ClaraWriteAuth {
  return {
    ok: false,
    needsAuthorization: true,
    summary,
    hint: "Peça autorização na conversa. Só chame de novo com authorized=true depois do sim.",
  };
}

export function claraWriteAuthorized(args: Record<string, unknown>) {
  return args.authorized === true;
}

function requireCategory(
  database: Database.Database,
  mode: Mode,
  category: string,
) {
  const name = category.trim();
  if (!name) throw new Error("Informe a categoria.");
  if (name.length > 80) throw new Error("O nome da categoria pode ter até 80 caracteres.");
  const exists = database
    .prepare("SELECT 1 FROM categories WHERE mode=? AND name=?")
    .get(mode, name);
  if (!exists) throw new Error("Categoria inválida.");
  return name;
}

function readTransaction(database: Database.Database, mode: Mode, id: string) {
  if (!id) throw new Error("Informe o lançamento.");
  const row = database
    .prepare(
      `SELECT id, description, amount, kind, date, status, category,
              account_id AS accountId, source, pluggy_type AS pluggyType,
              user_categorized AS userCategorized
       FROM transactions WHERE id=? AND mode=?`,
    )
    .get(id, mode) as
    | {
        id: string;
        description: string;
        amount: number;
        kind: TransactionKind;
        date: string;
        status: "paid" | "pending";
        category: string;
        accountId: string | null;
        source: string;
        pluggyType: string | null;
        userCategorized: number;
      }
    | undefined;
  if (!row) throw new Error("Lançamento não encontrado.");
  return row;
}

function assertAccount(
  database: Database.Database,
  mode: Mode,
  accountId: string | null,
  imported: boolean,
) {
  if (!accountId) return;
  const account = database
    .prepare(
      "SELECT 1 FROM accounts WHERE id=? AND mode=? AND (currency='BRL' OR ?=1)",
    )
    .get(accountId, mode, imported ? 1 : 0);
  if (!account) throw new Error("Conta inválida.");
}

function nextKindFromPluggy(pluggyType: string | null): TransactionKind | null {
  if (pluggyType === "CREDIT") return "income";
  if (pluggyType === "DEBIT") return "expense";
  return null;
}

function importedCategory(
  database: Database.Database,
  mode: Mode,
  description: string,
  kind: TransactionKind,
  category: string,
) {
  const fallback = categoryFallback(database, mode);
  if (kind === "transfer" && category === "Sem categoria")
    return fallback.transferCategory;
  if (kind !== "transfer" && category === fallback.transferCategory)
    return categorizeTransaction(
      { description, kind },
      listCategoryRules(database, mode),
      fallback,
    ).category;
  return category;
}

export function createMappedTransaction(
  database: Database.Database,
  input: {
    description: string;
    amount: number;
    kind?: string;
    date: string;
    status?: string;
    category?: string;
    accountId?: string | null;
    mode?: string;
  },
) {
  const mode = asMode(input.mode);
  const description = cleanTransactionDescription(input.description || "");
  if (!description) throw new Error("Informe a descrição.");
  if (description.length > 160)
    throw new Error("A descrição pode ter até 160 caracteres.");
  assertAmount(input.amount);
  assertDate(input.date || "");
  const kind = assertKind(input.kind || "expense");
  const status = input.status === "pending" ? "pending" : "paid";
  const category = requireCategory(
    database,
    mode,
    input.category || "Sem categoria",
  );
  const accountId = input.accountId || null;
  assertAccount(database, mode, accountId, false);
  const id = randomUUID();
  database
    .prepare(
      `INSERT INTO transactions(
         id, mode, description, amount, kind, date, status, category,
         account_id, user_categorized
       ) VALUES(?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(
      id,
      mode,
      description,
      input.amount,
      kind,
      input.date,
      status,
      category,
      accountId,
      category === "Sem categoria" ? 0 : 1,
    );
  return { ok: true, id, description, amount: input.amount, kind, category };
}

export function updateMappedTransaction(
  database: Database.Database,
  input: {
    id: string;
    description?: string;
    amount?: number;
    kind?: string;
    date?: string;
    status?: string;
    category?: string;
    accountId?: string | null;
    mode?: string;
  },
) {
  const mode = asMode(input.mode);
  const existing = readTransaction(database, mode, input.id);
  const imported = existing.source === "pluggy";
  const kind = assertKind(input.kind || existing.kind);
  let category = input.category
    ? requireCategory(database, mode, input.category)
    : existing.category;
  if (imported) {
    category = importedCategory(
      database,
      mode,
      existing.description,
      kind,
      category,
    );
    database
      .prepare(
        "UPDATE transactions SET category=?, kind=?, user_categorized=1 WHERE id=? AND mode=?",
      )
      .run(category, kind, existing.id, mode);
    return {
      ok: true,
      id: existing.id,
      kind,
      category,
      source: existing.source,
    };
  }
  const description = input.description
    ? cleanTransactionDescription(input.description)
    : existing.description;
  if (!description) throw new Error("Informe a descrição.");
  if (description.length > 160)
    throw new Error("A descrição pode ter até 160 caracteres.");
  const amount = input.amount ?? existing.amount;
  assertAmount(amount);
  const date = input.date || existing.date;
  assertDate(date);
  const status =
    input.status === "pending" || input.status === "paid"
      ? input.status
      : existing.status;
  const accountId =
    input.accountId === undefined ? existing.accountId : input.accountId;
  assertAccount(database, mode, accountId, false);
  const categoryChanged = category !== existing.category;
  const kindChanged = kind !== existing.kind;
  database
    .prepare(
      `UPDATE transactions
       SET description=?, amount=?, kind=?, date=?, status=?, category=?,
           account_id=?, user_categorized=CASE WHEN ? THEN 1 ELSE user_categorized END
       WHERE id=? AND mode=?`,
    )
    .run(
      description,
      amount,
      kind,
      date,
      status,
      category,
      accountId,
      categoryChanged || kindChanged ? 1 : 0,
      existing.id,
      mode,
    );
  return {
    ok: true,
    id: existing.id,
    kind,
    category,
    source: existing.source,
  };
}

export function deleteMappedTransaction(
  database: Database.Database,
  input: { id: string; mode?: string },
) {
  const mode = asMode(input.mode);
  const existing = readTransaction(database, mode, input.id);
  if (existing.source === "pluggy")
    throw new Error(
      "Registros importados são mantidos para evitar inconsistências na sincronização.",
    );
  database
    .prepare("DELETE FROM transactions WHERE id=? AND mode=?")
    .run(existing.id, mode);
  return { ok: true, id: existing.id };
}

export function setMappedTransactionKind(
  database: Database.Database,
  input: { id: string; kind: string; mode?: string },
) {
  return updateMappedTransaction(database, {
    id: input.id,
    kind: input.kind,
    mode: input.mode,
  });
}

export function markMappedInternalTransfer(
  database: Database.Database,
  input: { id: string; internal: boolean; mode?: string },
) {
  const mode = asMode(input.mode);
  const existing = readTransaction(database, mode, input.id);
  if (input.internal) {
    return updateMappedTransaction(database, {
      id: existing.id,
      kind: "transfer",
      category:
        existing.category === "Sem categoria"
          ? categoryFallback(database, mode).transferCategory
          : existing.category,
      mode,
    });
  }
  const restored = nextKindFromPluggy(existing.pluggyType);
  if (!restored)
    throw new Error(
      "Não há tipo original para desmarcar. Informe o tipo com set_transaction_kind.",
    );
  return updateMappedTransaction(database, {
    id: existing.id,
    kind: restored,
    mode,
  });
}

export function createMappedCategory(
  database: Database.Database,
  input: {
    name: string;
    color?: string;
    imageSlug?: string | null;
    mode?: string;
  },
) {
  const mode = asMode(input.mode);
  const name = input.name.trim();
  if (!name) throw new Error("Informe o nome da categoria.");
  if (name.length > 80)
    throw new Error("O nome da categoria pode ter até 80 caracteres.");
  const duplicate = database
    .prepare("SELECT id FROM categories WHERE mode=? AND name=?")
    .get(mode, name);
  if (duplicate) throw new Error("Já existe uma categoria com este nome.");
  const seed = defaultCategorySeed.find((row) => row.name === name);
  const color =
    input.color && /^#[0-9a-fA-F]{6}$/.test(input.color)
      ? input.color
      : seed?.color || "#737373";
  const imageSlug =
    input.imageSlug ||
    (isProLaboreCategory(name)
      ? categoryImages["Pró-labore"]
      : seed?.imageSlug) ||
    null;
  const maxSort = database
    .prepare(
      "SELECT coalesce(max(sort_order), -1) AS n FROM categories WHERE mode=?",
    )
    .get(mode) as { n: number };
  const id = randomUUID();
  database
    .prepare(
      "INSERT INTO categories(id,mode,name,color,image_slug,sort_order) VALUES(?,?,?,?,?,?)",
    )
    .run(id, mode, name, color, imageSlug, maxSort.n + 1);
  return { ok: true, id, name, color };
}

export function updateMappedCategory(
  database: Database.Database,
  input: {
    id: string;
    name?: string;
    color?: string;
    imageSlug?: string | null;
    mode?: string;
  },
) {
  const mode = asMode(input.mode);
  if (!input.id) throw new Error("Informe a categoria.");
  const existing = database
    .prepare(
      "SELECT id, name, color, image_slug AS imageSlug FROM categories WHERE id=? AND mode=?",
    )
    .get(input.id, mode) as
    | { id: string; name: string; color: string; imageSlug: string | null }
    | undefined;
  if (!existing) throw new Error("Categoria não encontrada.");
  const name = (input.name || existing.name).trim();
  if (!name) throw new Error("Informe o nome da categoria.");
  if (name.length > 80)
    throw new Error("O nome da categoria pode ter até 80 caracteres.");
  if (existing.name === "Sem categoria" && name !== "Sem categoria")
    throw new Error("A categoria padrão não pode ser renomeada.");
  const duplicate = database
    .prepare("SELECT id FROM categories WHERE mode=? AND name=? AND id!=?")
    .get(mode, name, existing.id);
  if (duplicate) throw new Error("Já existe uma categoria com este nome.");
  if (input.color && !/^#[0-9a-fA-F]{6}$/.test(input.color))
    throw new Error("Informe a cor no formato #RRGGBB.");
  const color = input.color || existing.color;
  const imageSlug =
    input.imageSlug === undefined ? existing.imageSlug : input.imageSlug;
  database
    .prepare(
      "UPDATE categories SET name=?, color=?, image_slug=? WHERE id=? AND mode=?",
    )
    .run(name, color, imageSlug, existing.id, mode);
  if (existing.name !== name) {
    database
      .prepare("UPDATE transactions SET category=? WHERE mode=? AND category=?")
      .run(name, mode, existing.name);
    database
      .prepare("UPDATE recurrings SET category=? WHERE mode=? AND category=?")
      .run(name, mode, existing.name);
    database
      .prepare("UPDATE goals SET category=? WHERE mode=? AND category=?")
      .run(name, mode, existing.name);
  }
  return { ok: true, id: existing.id, name, color };
}

export function deleteMappedCategory(
  database: Database.Database,
  input: { id: string; mode?: string },
) {
  const mode = asMode(input.mode);
  if (!input.id) throw new Error("Informe a categoria.");
  const existing = database
    .prepare("SELECT id, name FROM categories WHERE id=? AND mode=?")
    .get(input.id, mode) as { id: string; name: string } | undefined;
  if (!existing) throw new Error("Categoria não encontrada.");
  if (existing.name === "Sem categoria")
    throw new Error("A categoria padrão precisa ser mantida.");
  const count = database
    .prepare(
      `SELECT
         (SELECT count(*) FROM transactions WHERE mode=? AND category=?) +
         (SELECT count(*) FROM recurrings WHERE mode=? AND category=?) +
         (SELECT count(*) FROM goals WHERE mode=? AND category=?) AS n`,
    )
    .get(mode, existing.name, mode, existing.name, mode, existing.name) as {
    n: number;
  };
  if (count.n)
    throw new Error("Mova os registros desta categoria antes de excluí-la.");
  database
    .prepare("DELETE FROM categories WHERE id=? AND mode=?")
    .run(existing.id, mode);
  return { ok: true, id: existing.id, name: existing.name };
}
