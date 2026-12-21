import { expect, test } from "@playwright/test";

test.describe("Comidinhas da Ray — E2E Mobile", () => {
  test("E2E-01: Navegação mobile-first e tela de Chat semanal", async ({ page }) => {
    await page.goto("/chat");
    await expect(page.getByRole("heading", { name: "Chat da semana" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Marmitas:/i })).toBeVisible();
  });

  test("E2E-02: Tela Plano e navegação entre abas", async ({ page }) => {
    await page.goto("/plano");
    await expect(page.getByRole("link", { name: "Plano" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Chat" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Compras" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Você" }).first()).toBeVisible();
  });

  test("E2E-03: Tela Lista de compras com card de orçamento e adição de item avulso", async ({
    page,
  }) => {
    await page.goto("/compras");
    await expect(page.getByRole("heading", { name: "Lista de compras" })).toBeVisible();
    await expect(page.getByText("Comida desta semana")).toBeVisible();

    await page.getByLabel("Adicionar item avulso").fill("Papel toalha");
    await page.getByRole("button", { name: "Adicionar" }).click();
    await expect(page.getByText("Papel toalha")).toBeVisible();
  });
});
