import { expect, test } from "@playwright/test";
import { bookPart, openExample, openLook, runCommand } from "./helpers";

test("a book without numbering has none over the text either", async ({ page }) => {
  await openExample(page);
  await expect(page.locator(".text-place")).toContainText("Kapitel 1 · Köket");
  await runCommand(page, "Gå till Publicera");
  await openLook(page, "Kapitelrubrik");

  await page.locator(".design-row", { hasText: "Numrering" }).getByRole("button").click();
  await page.getByText("Ingen", { exact: true }).last().click();
  await expect(bookPart(page, "Kapitel 1. Brevet")).toBeVisible();
  await runCommand(page, "Gå till Skriv");

  await expect(page.locator(".text-place")).toContainText("Köket");
  await expect(page.locator(".text-place")).not.toContainText("Kapitel");
  await expect(page.locator(".chapter-title")).toHaveText("Brevet");
});
