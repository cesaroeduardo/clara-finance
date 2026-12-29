import { test, expect } from "@playwright/test";

test("categorias abrem o mapeamento em configurações", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Abrir Categorias" }).click();
  await page.getByRole("button", { name: "Como funciona" }).click();
  await expect(
    page.getByRole("heading", { name: "Configurações" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/tab=categorias/);
  await expect(page.getByRole("tab", { name: "Categorias" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("heading", { name: "Mapeamento" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Categorias de despesa" }),
  ).toBeVisible();
  await expect(
    page.getByText("A categoria enviada pelo banco não é usada."),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Corrigir e criar regras" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Regras no futuro e no passado" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Transferências entre contas" }),
  ).toBeVisible();
  await expect(page.getByText("não entram no total de despesas")).toBeVisible();
  await page.getByRole("tab", { name: "IA", exact: true }).click();
  await expect(page).toHaveURL(/tab=ia/);
  await expect(
    page.getByRole("heading", { name: "Conectar IA" }),
  ).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "Conectar IA" }),
  ).toBeVisible();
});

test("as abas de configurações mudam com o teclado", async ({ page }) => {
  await page.goto("/?tab=bancos");
  await expect(
    page.getByRole("heading", { name: "Configurações" }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Bancos" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Categorias" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page).toHaveURL(/tab=categorias/);
  await expect(page.getByRole("heading", { name: "Mapeamento" })).toBeVisible();
});
