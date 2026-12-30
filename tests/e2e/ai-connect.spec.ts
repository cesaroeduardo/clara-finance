import { test, expect } from "@playwright/test";

test("configurações mostram o seletor Conectar IA", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir Configurações" }).click();
  await expect(
    page.getByRole("heading", { name: "Configurações" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/tab=geral/);
  await page.getByRole("tab", { name: "IA", exact: true }).click();
  await expect(page).toHaveURL(/tab=ia/);
  await expect(
    page.getByRole("heading", { name: "Conectar IA" }),
  ).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "Conectar IA" }),
  ).toBeVisible();
  await expect(
    page.getByText("Conectar uma IA serve para mapear categorias"),
  ).toBeVisible();
  await expect(page.getByText("Claude Code")).toBeVisible();
  await expect(page.getByText("Codex CLI")).toBeVisible();
  await expect(page.getByText("Google Antigravity")).toBeVisible();
  await expect(page.getByText("Cursor CLI")).toBeVisible();
});
