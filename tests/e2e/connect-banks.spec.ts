import { test, expect } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });

test("primeira execução abre Configurações na aba Bancos", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Configurações" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/tab=bancos/);
  await expect(page.getByRole("tab", { name: "Bancos" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(
    page.getByRole("heading", { name: "Conectar bancos" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Explorar com dados de demonstração" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Você ainda pode gastar" }),
  ).toBeVisible();
  await expect(page).not.toHaveURL(/tab=/);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Você ainda pode gastar" }),
  ).toBeVisible();
});

test("atalho de Contas abre a aba Bancos", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("clara-connect-banks-skipped", "1");
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir Contas" }).click();
  await page
    .locator(".setup-shortcut")
    .getByRole("button", { name: "Conectar bancos" })
    .click();
  await expect(page).toHaveURL(/tab=bancos/);
  await expect(
    page.getByRole("heading", { name: "Conectar bancos" }),
  ).toBeVisible();
});
