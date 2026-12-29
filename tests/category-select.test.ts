import assert from "node:assert/strict";
import { test } from "node:test";
import {
  UNCATEGORIZED_CATEGORY,
  categoriesWithUncategorizedFirst,
  uncategorizedCategoryId,
  withUncategorizedFirst,
} from "../src/lib/category-select";

test("Sem categoria fica na frente e as demais mantêm a ordem", () => {
  assert.deepEqual(
    withUncategorizedFirst([
      "Alimentação",
      "Sem categoria",
      "Transporte",
      "Saúde",
    ]),
    ["Sem categoria", "Alimentação", "Transporte", "Saúde"],
  );
});

test("Sem categoria entra na lista mesmo quando ainda não aparece nos dados", () => {
  assert.deepEqual(withUncategorizedFirst(["Moradia", "Lazer"]), [
    UNCATEGORIZED_CATEGORY,
    "Moradia",
    "Lazer",
  ]);
  assert.deepEqual(withUncategorizedFirst([]), [UNCATEGORIZED_CATEGORY]);
});

test("categorias de regra colocam Sem categoria antes e preservam o restante", () => {
  const categories = [
    { id: "food", name: "Alimentação" },
    { id: "none", name: "Sem categoria" },
    { id: "transit", name: "Transporte" },
  ];
  assert.deepEqual(
    categoriesWithUncategorizedFirst(categories).map((category) => category.id),
    ["none", "food", "transit"],
  );
  assert.equal(uncategorizedCategoryId(categories), "none");
  assert.equal(
    uncategorizedCategoryId([{ id: "food", name: "Alimentação" }]),
    "",
  );
});
