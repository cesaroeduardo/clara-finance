/** Nome persistido da categoria padrão. Não é um registro extra no banco. */
export const UNCATEGORIZED_CATEGORY = "Sem categoria";

export function isUncategorizedCategory(name: string | null | undefined) {
  return !name || name === UNCATEGORIZED_CATEGORY;
}

/** Coloca "Sem categoria" na frente e preserva a ordem das demais. */
export function withUncategorizedFirst(names: string[]) {
  const rest: string[] = [];
  const seen = new Set<string>();
  for (const name of names) {
    if (!name || isUncategorizedCategory(name) || seen.has(name)) continue;
    seen.add(name);
    rest.push(name);
  }
  return [UNCATEGORIZED_CATEGORY, ...rest];
}

export function uncategorizedCategoryId(
  categories: { id: string; name: string }[],
) {
  return (
    categories.find((category) => category.name === UNCATEGORIZED_CATEGORY)
      ?.id ?? ""
  );
}

export function categoriesWithUncategorizedFirst<T extends { name: string }>(
  categories: T[],
) {
  const uncategorized = categories.filter(
    (category) => category.name === UNCATEGORIZED_CATEGORY,
  );
  const rest = categories.filter(
    (category) => category.name !== UNCATEGORIZED_CATEGORY,
  );
  return [...uncategorized, ...rest];
}
