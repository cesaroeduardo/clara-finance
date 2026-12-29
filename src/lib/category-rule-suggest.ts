import type Database from "better-sqlite3";
import { cleanTransactionDescription, normalizeText } from "./categorize";
import { UNCATEGORIZED_CATEGORY } from "./category-select";
import { categoryFallback, listCategoryRules } from "./category-rules";
import { manageCategoryRule } from "./manage-category-rules";
import { AppError } from "./http";
import type {
  CategoryRule,
  CategoryRuleAction,
  Mode,
  TransactionKind,
} from "./types";
import type {
  CategoryRuleOperator,
  CategoryRuleSuggestion,
} from "./category-rule-suggestion";

export type { CategoryRuleSuggestion };
export {
  categoryRuleSuggestionCount,
  categoryRuleSuggestionText,
} from "./category-rule-suggestion";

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

export function descriptionMatchesRule(
  description: string,
  pattern: string,
  operator: CategoryRuleOperator,
) {
  const text = categoryRuleMatchKey(description);
  const match = categoryRuleMatchKey(pattern);
  if (!text || !match) return false;
  return operator === "equals" ? text === match : text.includes(match);
}

function ruleExists(
  database: Database.Database,
  mode: Mode,
  matchKey: string,
  operator: CategoryRuleOperator,
  action: CategoryRuleAction,
) {
  return listCategoryRules(database, mode).some(
    (rule) =>
      rule.operator === operator &&
      rule.action === action &&
      normalizeText(rule.match).trim() === matchKey,
  );
}

function ruleMatchesDescription(description: string, rule: CategoryRule) {
  if (!rule.active) return false;
  return descriptionMatchesRule(description, rule.match, rule.operator);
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
    operator?: CategoryRuleOperator;
    action?: CategoryRuleAction;
  },
) {
  const operator = input.operator ?? "equals";
  const action = input.action ?? "category";
  return listModeTransactions(database, mode).filter((row) => {
    if (row.id === input.id) return false;
    if (!descriptionMatchesRule(row.description, input.description, operator))
      return false;
    if (action === "internal_transfer") return row.kind !== "transfer";
    return row.kind === input.kind;
  });
}

function transferCategory(database: Database.Database, mode: Mode) {
  const fallback = categoryFallback(database, mode);
  const named = database
    .prepare("SELECT id, name FROM categories WHERE mode=? AND name=?")
    .get(mode, fallback.transferCategory) as
    | { id: string; name: string }
    | undefined;
  return named;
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
  const match = cleanTransactionDescription(row.description);
  const matchKey = categoryRuleMatchKey(row.description);
  if (!matchKey) return null;

  if (row.kind === "transfer") {
    const transfer = transferCategory(database, mode);
    const categoryName =
      row.category && row.category !== UNCATEGORIZED_CATEGORY
        ? row.category
        : transfer?.name;
    const category = categoryName
      ? (database
          .prepare("SELECT id, name FROM categories WHERE mode=? AND name=?")
          .get(mode, categoryName) as { id: string; name: string } | undefined)
      : undefined;
    if (!category) return null;
    const similarCountEquals = similarTransactions(database, mode, {
      ...row,
      operator: "equals",
      action: "internal_transfer",
    }).length;
    const similarCountContains = similarTransactions(database, mode, {
      ...row,
      operator: "contains",
      action: "internal_transfer",
    }).length;
    const operator: CategoryRuleOperator =
      similarCountContains > 0 ? "contains" : "equals";
    if (!similarCountEquals && !similarCountContains) return null;
    if (ruleExists(database, mode, matchKey, operator, "internal_transfer"))
      return null;
    return {
      transactionId: row.id,
      similarCount:
        operator === "contains" ? similarCountContains : similarCountEquals,
      similarCountEquals,
      similarCountContains,
      pattern: match,
      category: category.name,
      categoryId: category.id,
      match,
      operator,
      action: "internal_transfer",
    };
  }

  if (!row.category || row.category === UNCATEGORIZED_CATEGORY) return null;
  if (
    options.previousCategory != null &&
    options.previousCategory === row.category
  )
    return null;
  const category = database
    .prepare("SELECT id FROM categories WHERE mode=? AND name=?")
    .get(mode, row.category) as { id: string } | undefined;
  if (!category) return null;
  const similarCountEquals = similarTransactions(database, mode, {
    ...row,
    operator: "equals",
  }).length;
  const similarCountContains = similarTransactions(database, mode, {
    ...row,
    operator: "contains",
  }).length;
  const operator: CategoryRuleOperator =
    similarCountEquals > 0 ? "equals" : "contains";
  if (!similarCountEquals && !similarCountContains) return null;
  if (ruleExists(database, mode, matchKey, operator, "category")) return null;
  return {
    transactionId: row.id,
    similarCount:
      operator === "equals" ? similarCountEquals : similarCountContains,
    similarCountEquals,
    similarCountContains,
    pattern: match,
    category: row.category,
    categoryId: category.id,
    match,
    operator,
    action: "category",
  };
}

export function applySuggestedCategoryRule(
  database: Database.Database,
  mode: Mode,
  transactionId: string,
  operator?: CategoryRuleOperator,
) {
  const suggestion = suggestCategoryRule(database, mode, transactionId);
  if (!suggestion)
    throw new AppError("Não há regra para criar a partir deste lançamento.");
  const chosen = operator ?? suggestion.operator;
  const similar = similarTransactions(database, mode, {
    id: suggestion.transactionId,
    description: suggestion.pattern,
    kind: (
      database
        .prepare("SELECT kind FROM transactions WHERE id=? AND mode=?")
        .get(transactionId, mode) as { kind: string }
    ).kind,
    operator: chosen,
    action: suggestion.action,
  });
  if (!similar.length)
    throw new AppError("Não há lançamentos parecidos para esta condição.");
  const created = manageCategoryRule(database, mode, "POST", {
    categoryId: suggestion.categoryId,
    match: suggestion.match,
    operator: chosen,
    action: suggestion.action,
    priority: suggestedCategoryRulePriority(database, mode, suggestion.pattern),
    active: true,
  });
  const updateCategory = database.prepare(
    `UPDATE transactions SET category=?
     WHERE id=? AND mode=? AND user_categorized=0`,
  );
  const updateTransfer = database.prepare(
    `UPDATE transactions SET kind='transfer', category=?
     WHERE id=? AND mode=? AND user_categorized=0`,
  );
  let updated = 0;
  database.transaction(() => {
    for (const row of similar) {
      if (row.userCategorized) continue;
      if (suggestion.action === "internal_transfer") {
        if (row.kind === "transfer" && row.category === suggestion.category)
          continue;
        updated += updateTransfer.run(suggestion.category, row.id, mode).changes;
        continue;
      }
      if (row.category === suggestion.category) continue;
      updated += updateCategory.run(suggestion.category, row.id, mode).changes;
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
