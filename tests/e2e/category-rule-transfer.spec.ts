import { test, expect } from "@playwright/test";

test.setTimeout(60_000);

test("regra de transferência interna aplica Resgate RDB com prévia", async ({
  page,
  request,
}) => {
  const first = await request.post("/api/manage/transactions?mode=personal", {
    data: {
      description: "Resgate RDB",
      amount: 18000,
      kind: "income",
      date: "2026-12-12",
      status: "paid",
      category: "Investimentos",
      accountId: null,
    },
  });
  const second = await request.post("/api/manage/transactions?mode=personal", {
    data: {
      description: "Resgate RDB caixinha",
      amount: 9000,
      kind: "income",
      date: "2026-12-13",
      status: "paid",
      category: "Investimentos",
      accountId: null,
    },
  });
  expect(first.status()).toBe(201);
  expect(second.status()).toBe(201);

  await page.goto("/");
  await page
    .getByRole("button", { name: "Abrir Categorias", exact: true })
    .click();
  await page
    .getByRole("radiogroup", {
      name: "Visualização de categorias",
      exact: true,
    })
    .getByRole("radio", { name: "Configuração", exact: true })
    .click();
  await page.getByRole("button", { name: "Adicionar regra", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Nova regra", exact: true });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("combobox", { name: "Efeito", exact: true }).click();
  await page
    .getByRole("option", { name: "Transferência interna", exact: true })
    .click();
  await dialog.getByLabel("Texto da descrição").fill("Resgate RDB");
  await page.screenshot({
    path: "work/category-rule-internal-transfer.png",
  });
  await dialog.getByRole("button", { name: "Salvar regra", exact: true }).click();

  const confirm = page.getByRole("alertdialog", {
    name: "Aplicar regra",
    exact: true,
  });
  await expect(confirm).toBeVisible();
  await expect(confirm).toContainText(
    "Nenhum lançamento será alterado sem incluir os editados manualmente. Aplicar agora?",
  );
  await confirm
    .getByText("Aplicar também aos editados manualmente", { exact: true })
    .click();
  await expect(confirm).toContainText(
    "Esta regra corresponde a 2 lançamentos existentes. Aplicar agora?",
  );
  await page.screenshot({ path: "work/category-rule-apply-confirm.png" });
  await confirm.getByRole("button", { name: "Sim", exact: true }).click();
  await expect(confirm).toHaveCount(0);

  const data = (await (
    await request.get("/api/data?mode=personal")
  ).json()) as {
    transactions: { description: string; kind: string }[];
    categoryRules: { match: string; action: string; operator: string }[];
  };
  expect(
    data.transactions.find((row) => row.description === "Resgate RDB")?.kind,
  ).toBe("transfer");
  expect(
    data.transactions.find((row) => row.description === "Resgate RDB caixinha")
      ?.kind,
  ).toBe("transfer");
  expect(
    data.categoryRules.some(
      (rule) =>
        rule.match === "Resgate RDB" &&
        rule.action === "internal_transfer" &&
        rule.operator === "contains",
    ),
  ).toBe(true);
});

test("marcar transferência interna oferece regra com contém ou igual", async ({
  page,
  request,
}) => {
  const first = await request.post("/api/manage/transactions?mode=personal", {
    data: {
      description: "RDB caixinha oferta",
      amount: 12000,
      kind: "income",
      date: "2026-12-14",
      status: "paid",
      category: "Sem categoria",
      accountId: null,
    },
  });
  const second = await request.post("/api/manage/transactions?mode=personal", {
    data: {
      description: "RDB caixinha oferta extra",
      amount: 8000,
      kind: "income",
      date: "2026-12-15",
      status: "paid",
      category: "Sem categoria",
      accountId: null,
    },
  });
  expect(first.status()).toBe(201);
  expect(second.status()).toBe(201);

  await page.goto("/");
  await page
    .getByRole("button", { name: "Abrir Lançamentos", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Editar RDB caixinha oferta", exact: true })
    .click();
  const editor = page.getByRole("dialog", {
    name: "Editar lançamento",
    exact: true,
  });
  await editor
    .getByRole("radio", { name: "Transferência interna", exact: true })
    .click();
  await editor
    .getByRole("button", { name: "Salvar alterações", exact: true })
    .click();

  const suggestion = page.getByRole("alertdialog", {
    name: "Criar regra de transferência",
    exact: true,
  });
  await expect(suggestion).toBeVisible();
  await expect(suggestion).toContainText(
    "Criar uma regra para sempre marcar como transferência interna?",
  );
  await expect(
    suggestion.getByRole("combobox", { name: "Condição", exact: true }),
  ).toContainText("Descrição contém");
  await page.screenshot({
    path: "work/internal-transfer-rule-suggestion.png",
  });
  await suggestion.getByRole("button", { name: "Sim", exact: true }).click();
  await expect(suggestion).toHaveCount(0);

  const data = (await (
    await request.get("/api/data?mode=personal")
  ).json()) as {
    transactions: { description: string; kind: string }[];
  };
  expect(
    data.transactions.find(
      (row) => row.description === "RDB caixinha oferta extra",
    )
      ?.kind,
  ).toBe("transfer");
});
