export type CategoryRuleOperator = "contains" | "equals";
export type CategoryRuleSuggestionAction = "category" | "internal_transfer";

export type CategoryRuleSuggestion = {
  transactionId: string;
  similarCount: number;
  similarCountEquals: number;
  similarCountContains: number;
  pattern: string;
  category: string;
  categoryId: string;
  match: string;
  operator: CategoryRuleOperator;
  action: CategoryRuleSuggestionAction;
};

export function categoryRuleSuggestionCount(
  suggestion: Pick<
    CategoryRuleSuggestion,
    "similarCountEquals" | "similarCountContains"
  >,
  operator: CategoryRuleOperator,
) {
  return operator === "equals"
    ? suggestion.similarCountEquals
    : suggestion.similarCountContains;
}

export function categoryRuleSuggestionText(suggestion: {
  similarCount: number;
  pattern: string;
  category: string;
  action?: CategoryRuleSuggestionAction;
}) {
  const similar =
    suggestion.similarCount === 1
      ? "1 lançamento parecido"
      : `${suggestion.similarCount} lançamentos parecidos`;
  if (suggestion.action === "internal_transfer")
    return `Encontramos ${similar} com '${suggestion.pattern}'. Criar uma regra para sempre marcar como transferência interna?`;
  return `Encontramos ${similar} com '${suggestion.pattern}'. Criar uma regra para sempre categorizar como ${suggestion.category}?`;
}
