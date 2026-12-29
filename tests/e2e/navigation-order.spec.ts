import { test, expect } from "@playwright/test";

test("Conversar fica logo abaixo de Metas na navegação", async ({ page }) => {
  await page.goto("/");
  const labels = await page
    .locator("#main-navigation .nav-item")
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("aria-label") ?? ""),
    );
  expect(labels.slice(0, 6)).toEqual([
    "Abrir Visão geral",
    "Abrir Lançamentos",
    "Abrir Recorrentes",
    "Abrir Investimentos",
    "Abrir Metas",
    "Abrir Conversar",
  ]);

  await page.keyboard.press("Control+K");
  const command = page.getByRole("dialog", { name: "Paleta de comandos" });
  await expect(command).toBeVisible();
  const names = await command
    .locator(".command-bar-section")
    .filter({ hasText: "Páginas" })
    .locator(".command-bar-item-title")
    .allTextContents();
  const metas = names.findIndex((text) => text === "Metas");
  const conversar = names.findIndex((text) => text === "Conversar");
  expect(metas).toBeGreaterThanOrEqual(0);
  expect(conversar).toBe(metas + 1);
});
