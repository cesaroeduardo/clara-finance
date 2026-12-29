export type CategoryRuleSuggestion = {
  transactionId: string;
  similarCount: number;
  pattern: string;
  category: string;
  categoryId: string;
  match: string;
  operator: "equals";
};

export function categoryRuleSuggestionText(suggestion: {
  similarCount: number;
  pattern: string;
  category: string;
}) {
  const similar =
    suggestion.similarCount === 1
      ? "1 lançamento parecido"
      : `${suggestion.similarCount} lançamentos parecidos`;
  return `Encontramos ${similar} com '${suggestion.pattern}'. Criar uma regra para sempre categorizar como ${suggestion.category}?`;
}
