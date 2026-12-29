import { test, expect, type Page } from "@playwright/test";

test.setTimeout(60_000);

async function optionLabels(page: Page) {
  return page.getByRole("option").allTextContents();
}

async function openNewExpense(page: Page) {
  await page
    .locator(".page-heading")
    .getByRole("button", { name: "Adicionar", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Nova saída", exact: true }).click();
}

test("selects de atribuição mostram Sem categoria primeiro e como padrão", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Você ainda pode gastar" }),
  ).toBeVisible();

  const filter = page.getByRole("combobox", {
    name: "Filtrar por categoria",
    exact: true,
  });
  await expect(filter).toContainText("Todas as categorias");
  await filter.click();
  const filterOptions = await optionLabels(page);
  expect(filterOptions[0]).toContain("Todas as categorias");
  expect(filterOptions[1]).toContain("Sem categoria");
  await page.keyboard.press("Escape");

  await openNewExpense(page);
  const created = page.getByRole("dialog", {
    name: "Novo lançamento",
    exact: true,
  });
  const category = created.getByRole("combobox", {
    name: "Categoria",
    exact: true,
  });
  await expect(category).toContainText("Sem categoria");
  await category.click();
  const assignmentOptions = await optionLabels(page);
  expect(assignmentOptions[0]).toContain("Sem categoria");
  expect(
    assignmentOptions.slice(1).some((label) => label.includes("Sem categoria")),
  ).toBe(false);
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(page.getByRole("option").first()).toBeVisible();
  await page.waitForTimeout(350);
  await page.screenshot({
    path: "work/category-select-sem-categoria.png",
  });
  await page.keyboard.press("Escape");
  await created
    .getByLabel("Descrição", { exact: true })
    .fill("Lançamento sem categoria padrão");
  await created.getByLabel("Valor (R$)", { exact: true }).fill("10,00");
  await created.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(created).toHaveCount(0);

  const data = (await (
    await request.get("/api/data?mode=personal")
  ).json()) as { transactions: { description: string; category: string }[] };
  expect(
    data.transactions.find(
      (row) => row.description === "Lançamento sem categoria padrão",
    )?.category,
  ).toBe("Sem categoria");

  await page
    .getByRole("button", { name: "Abrir Lançamentos", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Buscar lançamento" })
    .fill("Lançamento sem categoria padrão");
  await page
    .getByRole("button", {
      name: "Editar Lançamento sem categoria padrão",
      exact: true,
    })
    .click();
  const uncategorizedEdit = page.getByRole("dialog", {
    name: "Editar lançamento",
    exact: true,
  });
  await expect(
    uncategorizedEdit.getByRole("combobox", {
      name: "Categoria",
      exact: true,
    }),
  ).toContainText("Sem categoria");
  await uncategorizedEdit
    .getByRole("combobox", { name: "Categoria", exact: true })
    .click();
  await page.getByRole("option", { name: "Alimentação", exact: true }).click();
  await uncategorizedEdit
    .getByRole("button", { name: "Salvar alterações", exact: true })
    .click();
  await expect(uncategorizedEdit).toHaveCount(0);

  await page
    .getByRole("button", {
      name: "Editar Lançamento sem categoria padrão",
      exact: true,
    })
    .click();
  const categorizedEdit = page.getByRole("dialog", {
    name: "Editar lançamento",
    exact: true,
  });
  await expect(
    categorizedEdit.getByRole("combobox", {
      name: "Categoria",
      exact: true,
    }),
  ).toContainText("Alimentação");
  await categorizedEdit
    .getByRole("combobox", { name: "Categoria", exact: true })
    .click();
  expect((await optionLabels(page))[0]).toContain("Sem categoria");
});

test("nova regra usa Sem categoria e o filtro mantém Todas primeiro", async ({
  page,
}) => {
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

  const filter = page.getByRole("combobox", {
    name: "Filtrar regras por categoria",
    exact: true,
  });
  await expect(filter).toContainText("Todas as categorias");
  await filter.click();
  const filterOptions = await optionLabels(page);
  expect(filterOptions[0]).toContain("Todas as categorias");
  expect(filterOptions[1]).toContain("Sem categoria");
  await page.keyboard.press("Escape");

  await page
    .getByRole("button", { name: "Adicionar regra", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Nova regra", exact: true });
  const category = dialog.getByRole("combobox", {
    name: "Categoria",
    exact: true,
  });
  await expect(category).toContainText("Sem categoria");
  await category.click();
  expect((await optionLabels(page))[0]).toContain("Sem categoria");
});
