import { test, expect } from "@playwright/test";

test("categorias explicam mapeamento, transferências e conectar IA", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Abrir Categorias" }).click();
  await page.getByRole("button", { name: "Como funciona" }).click();
  await expect(
    page.getByRole("heading", { name: "Mapeamento e IA" }),
  ).toBeVisible();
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
  await expect(
    page.getByText("não entram no total de despesas"),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Conectar uma IA" }),
  ).toBeVisible();
  await expect(
    page.getByText("Os dados enviados vão para o provedor escolhido, na nuvem.").first(),
  ).toBeVisible();
  await expect(
    page.getByRole("radiogroup", { name: "Conectar IA" }),
  ).toBeVisible();
});
