import { test, expect } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });

test("primeira execução abre Configurações em Conectar bancos", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Configurações" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Conectar bancos" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Explorar com dados de demonstração" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Você ainda pode gastar" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Você ainda pode gastar" }),
  ).toBeVisible();
});
