// What left the top bar, the sheet and Redigera's margin is still at hand in the menus.
import { expect, test, type Page } from "@playwright/test";
import { openExample, sidebar } from "./helpers";

const openMenu = async (page: Page) => {
  await page.getByRole("button", { name: "Meny", exact: true }).click();
  await page.getByRole("menuitem", { name: "Läsa och visa" }).click();
};

test("Skrivinställningar opens from the menu, under its button, and a click outside closes it", async ({
  page,
}) => {
  await openExample(page);
  await openMenu(page);
  await page.getByRole("menuitem", { name: "Skrivinställningar" }).click();

  const panel = page.getByRole("dialog", { name: "Skrivinställningar" });
  await expect(panel).toBeInViewport({ ratio: 1 });
  await page.locator(".ProseMirror p").first().click();
  await expect(panel).toBeHidden();
});

test("the book is read from the menu", async ({ page }) => {
  await openExample(page);
  await openMenu(page);

  await page.getByRole("menuitem", { name: "Läs som bok" }).click();

  await expect(page.locator(".read-view")).toBeVisible();
});

test("read news waits under Hjälp in the menu", async ({ page }) => {
  await openExample(page);
  await page.getByRole("button", { name: "Hjälp och feedback" }).click();

  await page.getByRole("menuitem", { name: /Nytt i Skrivro/ }).click();

  await expect(page.getByRole("dialog", { name: /Nytt i Skrivro/ })).toBeVisible();
});

test("the tree's tools show when the pointer or the keyboard comes to the sidebar", async ({
  page,
}) => {
  await openExample(page);
  const tool = sidebar(page).getByRole("button", { name: "Fäll ihop alla" });
  await page.locator(".ProseMirror p").first().click();
  await expect(tool).toHaveCSS("opacity", "0");

  await sidebar(page).hover();
  await expect(tool).toHaveCSS("opacity", "1");
  await page.locator(".ProseMirror p").first().hover();
  await expect(tool).toHaveCSS("opacity", "0");

  await tool.focus();
  await expect(tool).toHaveCSS("opacity", "1");
});

for (const width of [720, 861, 1440]) {
  test(`the top bar fits a window ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await openExample(page);

    const bar = page.locator(".topbar");

    expect(await bar.evaluate((each) => each.scrollWidth <= each.clientWidth)).toBe(true);
  });
}
