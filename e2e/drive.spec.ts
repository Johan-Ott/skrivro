import { expect, test } from "@playwright/test";
import { sentToDrive, signInToFakeGoogle } from "./fakeGoogle";
import { cursorAtSceneEnd, editor, openExample } from "./helpers";

const OPEN_SCENE = "01J9Z4K2QX0000000000000001.md";

test("a sign-in that Google ended shows beside the book and leads to signing in again", async ({
  page,
}) => {
  await signInToFakeGoogle(page, 401);

  await page.getByRole("button", { name: "Synken har stannat. Logga in på Google igen." }).click();

  const settings = page.getByRole("dialog", { name: "Inställningar" });
  await expect(settings.getByRole("heading", { name: "Konto" })).toBeVisible();
  await expect(settings.getByRole("button", { name: "Logga in med Google" })).toBeVisible();
});

test("going to the shelf sends what was just written, long before the next sync", async ({
  page,
}) => {
  await signInToFakeGoogle(page);
  await expect(editor(page)).toContainText("Brevet låg på köksbordet");
  const timesSent = async () =>
    (await sentToDrive(page)).filter((name) => name === OPEN_SCENE).length;
  await expect.poll(timesSent).toBe(1);

  await cursorAtSceneEnd(page);
  await page.keyboard.type(" Det sista jag skrev.");
  await page.getByRole("button", { name: "Meny" }).first().click();
  await page.getByRole("menuitem", { name: "Bokhylla" }).click();

  await expect.poll(timesSent).toBe(2);
});

test("without Google nothing is said about the sync", async ({ page }) => {
  await openExample(page);

  await expect(page.getByText(/Synken/)).toBeHidden();
});
