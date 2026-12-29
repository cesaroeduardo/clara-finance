import type Database from "better-sqlite3";
import { matchingCategoryRule } from "./categorize";
import { listCategoryRules } from "./category-rules";
import { categoryRuleSchema } from "./validation";
import type { CategoryRule, Mode } from "./types";

type ApplyRow = {
  id: string;
  description: string;
  kind: string;
  category: string;
  userCategorized: number;
};

function categoryName(
  database: Database.Database,
  mode: Mode,
  categoryId: string,
) {
  const category = database
    .prepare("SELECT name FROM categories WHERE id=? AND mode=?")
    .get(categoryId, mode) as { name: string } | undefined;
  return category?.name;
}

function rulesWithDraft(
  rules: CategoryRule[],
  draft: CategoryRule,
  editingId?: string,
) {
  const next = editingId
    ? rules.map((rule) => (rule.id === editingId ? draft : rule))
    : [...rules, draft];
  return next
    .map((rule, index) => ({ rule, index }))
    .sort(
      (left, right) =>
        left.rule.priority - right.rule.priority || left.index - right.index,
    )
    .map((item) => item.rule);
}

function wouldChange(row: ApplyRow, rule: CategoryRule) {
  if (rule.action === "internal_transfer")
    return row.kind !== "transfer" || row.category !== rule.category;
  return row.category !== rule.category;
}

function matchingRows(
  database: Database.Database,
  mode: Mode,
  rules: CategoryRule[],
  ruleId: string,
) {
  const rows = database
    .prepare(
      `SELECT id, description, kind, category,
              user_categorized AS userCategorized
       FROM transactions WHERE mode=?`,
    )
    .all(mode) as ApplyRow[];
  return rows.filter((row) => {
    const winner = matchingCategoryRule(row.description, rules);
    return winner?.id === ruleId && wouldChange(row, winner);
  });
}

export function previewCategoryRule(
  database: Database.Database,
  mode: Mode,
  body: Record<string, unknown>,
) {
  const parsed = categoryRuleSchema.parse(body);
  const name = categoryName(database, mode, parsed.categoryId);
  if (!name) return { affected: 0, manual: 0 };
  const editingId = typeof body.id === "string" ? body.id : undefined;
  const draft: CategoryRule = {
    id: editingId || "__draft__",
    categoryId: parsed.categoryId,
    category: name,
    match: parsed.match,
    operator: parsed.operator,
    action: parsed.action,
    priority: parsed.priority,
    active: parsed.active,
  };
  const rules = rulesWithDraft(
    listCategoryRules(database, mode),
    draft,
    editingId,
  );
  const rows = matchingRows(database, mode, rules, draft.id);
  return {
    affected: rows.filter((row) => !row.userCategorized).length,
    manual: rows.filter((row) => row.userCategorized).length,
  };
}

export function applySavedCategoryRule(
  database: Database.Database,
  mode: Mode,
  ruleId: string,
  includeManual: boolean,
) {
  const rules = listCategoryRules(database, mode);
  const rule = rules.find((item) => item.id === ruleId);
  if (!rule?.active) return 0;
  const rows = matchingRows(database, mode, rules, rule.id).filter(
    (row) => includeManual || !row.userCategorized,
  );
  const updateCategory = database.prepare(
    "UPDATE transactions SET category=? WHERE id=? AND mode=?",
  );
  const updateTransfer = database.prepare(
    "UPDATE transactions SET kind='transfer', category=? WHERE id=? AND mode=?",
  );
  let updated = 0;
  database.transaction(() => {
    for (const row of rows) {
      updated +=
        rule.action === "internal_transfer"
          ? updateTransfer.run(rule.category, row.id, mode).changes
          : updateCategory.run(rule.category, row.id, mode).changes;
    }
  })();
  return updated;
}
