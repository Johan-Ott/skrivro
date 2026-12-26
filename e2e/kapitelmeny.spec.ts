import { expect, test, type Page } from "@playwright/test";
import { editor, openExample } from "./helpers";

test.beforeEach(async ({ page }) => {
  await openExample(page);
  await editor(page).click();
});

const header = (page: Page) => page.locator(".text-header");

test("the scene's header holds the place and one menu, not four buttons", async ({ page }) => {
  await expect(header(page).getByRole("button")).toHaveCount(1);
  await expect(header(page).getByRole("button", { name: "Meny för kapitlet" })).toBeVisible();
});

test("När is in the menu with its text, which takes the cursor to it", async ({ page }) => {
  const when = header(page).getByRole("textbox", { name: "När händer det?" });
  await expect(when).toHaveCount(0);

  await header(page).getByRole("button", { name: "Meny för kapitlet" }).click();
  const row = page.getByRole("menuitem", { name: "När händer det…" });
  await expect(row).toContainText("Januari");
  await row.click();

  await expect(when).toBeFocused();
  await expect(when).toHaveValue("Januari");
});

test("Läs kapitlet is in the menu and opens the chapter", async ({ page }) => {
  await header(page).getByRole("button", { name: "Meny för kapitlet" }).click();
  await page.getByRole("menuitem", { name: "Läs kapitlet" }).click();

  await expect(page.locator(".read-view")).toBeVisible();
});

test("a chapter is shown alone in the sidebar, and Hela boken brings the book back", async ({
  page,
}) => {
  await page.locator(".tree").getByText("2. Fyren").click({ button: "right" });
  await page.getByRole("menuitem", { name: "Visa bara kapitlet" }).click();

  const tree = page.locator(".sidebar .tree");
  await expect(tree).not.toContainText("1. Brevet");
  await expect(tree).toContainText("Fyren");
  await page.getByRole("button", { name: "Hela boken" }).click();
  await expect(tree).toContainText("1. Brevet");
});
