// What is shown in little room, and what may not lie over something else.
import { expect, test, type Locator } from "@playwright/test";
import { columnToggle, openExample, selectFirstWord } from "./helpers";

const fits = (element: Locator) =>
  element.evaluate(
    (box) => box.scrollWidth <= box.clientWidth && box.scrollHeight <= box.clientHeight,
  );

test("beside the right column Redigera's row keeps the way to the editor behind ⋯", async ({
  page,
}) => {
  await page.setViewportSize({ width: 720, height: 500 });
  await openExample(page);
  await page.getByRole("tablist", { name: "Steg" }).getByRole("tab", { name: "Redigera" }).click();
  await columnToggle(page).click();
  const walk = page.getByRole("toolbar", { name: "Genomgång" });

  await walk.getByRole("button", { name: "Mer" }).click();

  await expect(page.getByRole("menuitem", { name: "Skicka till redaktör…" })).toBeVisible();
  expect(await fits(walk)).toBe(true);
});

test("the format row counts the whole scene until words are selected", async ({ page }) => {
  await openExample(page);
  const words = page.getByRole("toolbar", { name: "Formatering" }).locator(".selection-words");
  await expect(words).toHaveText("94 ord");

  await selectFirstWord(page);

  await expect(words).toHaveText("1 ord");
});

test("a pressed button's tip does not come back over the menu it opened", async ({ page }) => {
  await openExample(page);
  const profile = page.getByRole("button", { name: "Din profil" });
  await profile.hover();
  await expect(page.locator(".tooltip.shown")).toHaveText("Din profil");

  await profile.click();
  await profile.hover({ position: { x: 5, y: 5 }, force: true });
  await page.waitForTimeout(700);

  await expect(page.locator(".tooltip.shown")).toHaveCount(0);
});

test("on a phone the search's filter chips are shown whole", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openExample(page);

  await page.getByRole("button", { name: "Sök" }).first().click();

  const filters = page.getByRole("group", { name: "Visa bara" });
  await expect(filters).toBeVisible();
  expect(await filters.evaluate((row) => row.scrollHeight <= row.clientHeight)).toBe(true);
});
