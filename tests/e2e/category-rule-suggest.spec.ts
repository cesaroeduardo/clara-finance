import { test, expect } from "@playwright/test";

test.setTimeout(60_000);

const cafe = {
  description: "Cafe Avenida",
  amount: 2200,
  kind: "expense",
  date: "2026-12-12",
  status: "paid",
  category: "Sem categoria",
  accountId: null,
};

test("ao categorizar lançamento parecido pergunta se cria regra geral", async ({
  page,
  request,
}) => {
  const first = await request.post("/api/manage/transactions?mode=personal", {
    data: cafe,
  });
  const second = await request.post("/api/manage/transactions?mode=personal", {
    data: { ...cafe, description: "CAFÉ AVENIDA" },
  });
  expect(first.status()).toBe(201);
  expect(second.status()).toBe(201);
  const source = (await first.json()) as { id: string };

  await page.goto("/");
  await page
    .getByRole("button", { name: "Abrir Lançamentos", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Editar Cafe Avenida", exact: true })
    .click();
  const editor = page.getByRole("dialog", {
    name: "Editar lançamento",
    exact: true,
  });
  await editor
    .getByRole("combobox", { name: "Categoria", exact: true })
    .click();
  await page.getByRole("option", { name: "Restaurantes", exact: true }).click();
  await editor
    .getByRole("button", { name: "Salvar alterações", exact: true })
    .click();
  await expect(editor).toHaveCount(0);

  const suggestion = page.getByRole("alertdialog", {
    name: "Criar regra de categoria",
    exact: true,
  });
  await expect(suggestion).toBeVisible();
  await expect(suggestion).toContainText(
    "Encontramos 1 lançamento parecido com 'Cafe Avenida'. Criar uma regra para sempre categorizar como Restaurantes?",
  );
  await expect(suggestion.getByRole("button", { name: "Não" })).toBeFocused();
  await page.screenshot({ path: "work/category-rule-suggestion-dialog.png" });
  await page.keyboard.press("Escape");
  await expect(suggestion).toHaveCount(0);

  const afterDecline = (await (
    await request.get("/api/data?mode=personal")
  ).json()) as {
    transactions: { id: string; description: string; category: string }[];
    categoryRules: { match: string; category: string }[];
  };
  expect(
    afterDecline.transactions.find((row) => row.id === source.id)?.category,
  ).toBe("Restaurantes");
  expect(
    afterDecline.transactions.find((row) => row.description === "CAFÉ AVENIDA")
      ?.category,
  ).toBe("Sem categoria");
  expect(
    afterDecline.categoryRules.some(
      (rule) =>
        rule.match === "Cafe Avenida" && rule.category === "Restaurantes",
    ),
  ).toBe(false);

  await page
    .getByRole("button", { name: "Editar Cafe Avenida", exact: true })
    .click();
  const again = page.getByRole("dialog", {
    name: "Editar lançamento",
    exact: true,
  });
  await again.getByRole("combobox", { name: "Categoria", exact: true }).click();
  await page.getByRole("option", { name: "Alimentação", exact: true }).click();
  await again
    .getByRole("button", { name: "Salvar alterações", exact: true })
    .click();
  const confirm = page.getByRole("alertdialog", {
    name: "Criar regra de categoria",
    exact: true,
  });
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button", { name: "Sim", exact: true }).click();
  await expect(confirm).toHaveCount(0);
  await expect(page.getByText("Regra criada.")).toBeVisible();

  const afterConfirm = (await (
    await request.get("/api/data?mode=personal")
  ).json()) as {
    transactions: { description: string; category: string }[];
    categoryRules: { match: string; operator: string; category: string }[];
  };
  expect(
    afterConfirm.transactions.find((row) => row.description === "CAFÉ AVENIDA")
      ?.category,
  ).toBe("Alimentação");
  expect(
    afterConfirm.categoryRules.some(
      (rule) =>
        rule.match === "Cafe Avenida" &&
        rule.operator === "equals" &&
        rule.category === "Alimentação",
    ),
  ).toBe(true);
});
