import type Database from "better-sqlite3";
import { cleanTransactionDescription, normalizeText } from "./categorize";
import { UNCATEGORIZED_CATEGORY } from "./category-select";
import { listCategoryRules } from "./category-rules";
import { manageCategoryRule } from "./manage-category-rules";
import { AppError } from "./http";
import type { CategoryRule, Mode, TransactionKind } from "./types";
import type { CategoryRuleSuggestion } from "./category-rule-suggestion";

export type { CategoryRuleSuggestion };
export { categoryRuleSuggestionText } from "./category-rule-suggestion";

type TransactionMatchRow = {
  id: string;
  description: string;
  kind: string;
  category: string;
  userCategorized: number;
};

/** Mesma chave usada pelas category_rules: descrição limpa, sem acento e em minúsculas. */
export function categoryRuleMatchKey(description: string) {
  return normalizeText(cleanTransactionDescription(description || "")).trim();
}

export function sameCategoryRuleDescription(left: string, right: string) {
  const key = categoryRuleMatchKey(left);
  return Boolean(key) && key === categoryRuleMatchKey(right);
}

function equalRuleExists(
  database: Database.Database,
  mode: Mode,
  matchKey: string,
) {
  return listCategoryRules(database, mode).some(
    (rule) =>
      rule.operator === "equals" &&
      normalizeText(rule.match).trim() === matchKey,
  );
}

function ruleMatchesDescription(description: string, rule: CategoryRule) {
  if (!rule.active) return false;
  const text = categoryRuleMatchKey(description);
  const match = normalizeText(rule.match).trim();
  if (!text || !match) return false;
  return rule.operator === "equals" ? text === match : text.includes(match);
}

/** Prioridade menor vence. Fica à frente das regras que já casam, sem alterá-las. */
export function suggestedCategoryRulePriority(
  database: Database.Database,
  mode: Mode,
  description: string,
) {
  const matching = listCategoryRules(database, mode).filter((rule) =>
    ruleMatchesDescription(description, rule),
  );
  if (!matching.length) return 0;
  const best = Math.min(...matching.map((rule) => rule.priority));
  return best > 0 ? best - 1 : 0;
}

function listModeTransactions(database: Database.Database, mode: Mode) {
  return database
    .prepare(
      `SELECT id, description, kind, category,
              user_categorized AS userCategorized
       FROM transactions WHERE mode=?`,
    )
    .all(mode) as TransactionMatchRow[];
}

export function similarTransactions(
  database: Database.Database,
  mode: Mode,
  input: {
    id: string;
    description: string;
    kind: string;
  },
) {
  return listModeTransactions(database, mode).filter(
    (row) =>
      row.id !== input.id &&
      row.kind === input.kind &&
      sameCategoryRuleDescription(row.description, input.description),
  );
}

export function suggestCategoryRule(
  database: Database.Database,
  mode: Mode,
  transactionId: string,
  options: { previousCategory?: string | null } = {},
): CategoryRuleSuggestion | null {
  const row = database
    .prepare(
      `SELECT id, description, kind, category
       FROM transactions WHERE id=? AND mode=?`,
    )
    .get(transactionId, mode) as
    | {
        id: string;
        description: string;
        kind: TransactionKind;
        category: string;
      }
    | undefined;
  if (!row) return null;
  if (!row.category || row.category === UNCATEGORIZED_CATEGORY) return null;
  if (
    options.previousCategory != null &&
    options.previousCategory === row.category
  )
    return null;
  const match = cleanTransactionDescription(row.description);
  const matchKey = categoryRuleMatchKey(row.description);
  if (!matchKey) return null;
  if (equalRuleExists(database, mode, matchKey)) return null;
  const category = database
    .prepare("SELECT id FROM categories WHERE mode=? AND name=?")
    .get(mode, row.category) as { id: string } | undefined;
  if (!category) return null;
  const similar = similarTransactions(database, mode, row);
  if (!similar.length) return null;
  return {
    transactionId: row.id,
    similarCount: similar.length,
    pattern: match,
    category: row.category,
    categoryId: category.id,
    match,
    operator: "equals",
  };
}

export function applySuggestedCategoryRule(
  database: Database.Database,
  mode: Mode,
  transactionId: string,
) {
  const suggestion = suggestCategoryRule(database, mode, transactionId);
  if (!suggestion)
    throw new AppError("Não há regra para criar a partir deste lançamento.");
  const created = manageCategoryRule(database, mode, "POST", {
    categoryId: suggestion.categoryId,
    match: suggestion.match,
    operator: suggestion.operator,
    priority: suggestedCategoryRulePriority(database, mode, suggestion.pattern),
    active: true,
  });
  const similar = similarTransactions(database, mode, {
    id: suggestion.transactionId,
    description: suggestion.pattern,
    kind: (
      database
        .prepare("SELECT kind FROM transactions WHERE id=? AND mode=?")
        .get(transactionId, mode) as { kind: string }
    ).kind,
  });
  const update = database.prepare(
    `UPDATE transactions SET category=?
     WHERE id=? AND mode=? AND user_categorized=0`,
  );
  let updated = 0;
  database.transaction(() => {
    for (const row of similar) {
      if (row.userCategorized) continue;
      if (row.category === suggestion.category) continue;
      updated += update.run(suggestion.category, row.id, mode).changes;
    }
  })();
  return {
    ok: true as const,
    id: created.id,
    updated,
    category: suggestion.category,
    pattern: suggestion.pattern,
  };
}
