import { expect, test, type Locator, type Page } from "@playwright/test";
import { openExample, sidebar } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await openExample(page);
});

async function showShelf(page: Page) {
  await page.getByRole("button", { name: "Meny", exact: true }).click();
  await page.getByRole("menuitem", { name: "Bokhylla" }).click();
}

async function openRename(page: Page) {
  await showShelf(page);
  await page.locator(".book").getByRole("button", { name: "Bokens meny" }).click();
  await page.getByRole("menuitem", { name: "Byt namn…" }).click();
  return page.getByRole("dialog", { name: "Byt namn på boken" });
}

async function openTitleQuestion(page: Page) {
  await showShelf(page);
  await page.getByRole("button", { name: "+ Ny bok" }).click();
  for (let step = 0; step < 2; step++)
    await page.getByRole("button", { name: "Fortsätt", exact: true }).click();
  return page.getByPlaceholder("Arbetstitel duger");
}

/** Selects the field's text with the mouse, letting go at the window's left edge. */
async function selectPastTheDialog(page: Page, field: Locator) {
  const box = await field.boundingBox();
  if (!box) throw new Error("The field is not shown.");
  const middle = box.y + box.height / 2;
  await page.mouse.move(box.x + 40, middle);
  await page.mouse.down();
  await page.mouse.move(5, middle, { steps: 5 });
  await page.mouse.up();
}

/** Every file and folder refuses its new name, as when a sync client holds the file. */
const lockFiles = (page: Page) =>
  page.evaluate(async () => {
    const path = "/src/app/platform.ts";
    const { platform } = (await import(path)) as {
      platform: { fileSystem: { rename: (from: string, to: string) => Promise<void> } };
    };
    platform.fileSystem.rename = () => Promise.reject(new Error("Access is denied. (os error 5)"));
  });

test("selecting the title past the dialog's edge keeps Byt namn open", async ({ page }) => {
  const dialog = await openRename(page);

  await selectPastTheDialog(page, dialog.getByRole("textbox"));
  await page.keyboard.type("Isen");
  await dialog.getByRole("button", { name: "Byt namn" }).click();

  await expect(page.locator(".book").first()).toContainText("Isen");
});

test("selecting the title past the book's edge keeps Ny bok and its answers", async ({ page }) => {
  const title = await openTitleQuestion(page);
  await title.fill("Isen");

  await selectPastTheDialog(page, title);
  await page.waitForTimeout(600);

  await expect(title).toHaveValue("Isen");
});

test("a click outside still closes Byt namn", async ({ page }) => {
  const dialog = await openRename(page);

  await page.mouse.click(5, 400);

  await expect(dialog).toBeHidden();
});

test("a new title that cannot be saved is told on the shelf", async ({ page }) => {
  const dialog = await openRename(page);
  await lockFiles(page);

  await dialog.getByRole("textbox").fill("Isen");
  await dialog.getByRole("button", { name: "Byt namn" }).click();

  await expect(page.getByRole("alert")).toContainText("Boken kunde inte byta namn. Filen används");
});

test("a book that cannot be made is told over Ny bok, which keeps its answers", async ({
  page,
}) => {
  const title = await openTitleQuestion(page);
  await lockFiles(page);

  await title.fill("Isen");
  await page.getByRole("button", { name: "Skapa boken" }).click();

  await expect(page.getByRole("alert")).toContainText("Boken kunde inte skapas. Filen används");
  await expect(title).toHaveValue("Isen");
});

const titleInSidebar = (page: Page) => sidebar(page).locator(".book-title-button");

const chooseRename = (page: Page) =>
  page.getByRole("menuitem", { name: "Byt namn på boken…" }).click();

const WAYS_TO_RENAME: [string, (page: Page) => Promise<void>][] = [
  [
    "the menu beside its title",
    async (page) => {
      await sidebar(page).getByRole("button", { name: "Lägg till", exact: true }).click();
      await chooseRename(page);
    },
  ],
  [
    "a right-click on its title",
    async (page) => {
      await titleInSidebar(page).click({ button: "right" });
      await chooseRename(page);
    },
  ],
  ["a double-click on its title", (page) => titleInSidebar(page).dblclick()],
  [
    "the heading in Innehåll",
    async (page) => {
      await titleInSidebar(page).click();
      await page.getByRole("heading", { level: 1 }).getByRole("button").click();
    },
  ],
  [
    "Boken in the top bar's menu",
    async (page) => {
      await page.getByRole("button", { name: "Meny", exact: true }).click();
      await page.getByRole("menuitem", { name: /^Boken\W*$/ }).click();
      await chooseRename(page);
    },
  ],
];

for (const [way, start] of WAYS_TO_RENAME) {
  test(`an open book is renamed from ${way}, and keeps the name on the shelf`, async ({ page }) => {
    await start(page);
    await expect(page.getByRole("dialog", { name: "Byt namn på boken" })).toBeVisible();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("Isen");
    await page.keyboard.press("Enter");

    await expect(titleInSidebar(page)).toHaveText("Isen");
    await showShelf(page);
    await expect(page.locator(".book").first()).toContainText("Isen");
  });
}

test("an open book is renamed on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Meny", exact: true }).click();
  await page.getByRole("menuitem", { name: /^Boken\W*$/ }).click();
  await page.getByRole("menuitem", { name: "Byt namn på boken…" }).click();

  await page.getByRole("dialog").getByRole("textbox").fill("Isen");
  await page.getByRole("button", { name: "Byt namn", exact: true }).click();

  await expect(page.getByText("Isen", { exact: true }).first()).toBeVisible();
});
