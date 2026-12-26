import { expect, test } from "@playwright/test";
import { cursorAtSceneEnd, editor, openExample, selectFirstWord, treeRow } from "./helpers";

// Sök: through the whole book, notes too, with its hit list, narrowed by steps, or in the scene.

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await openExample(page);
});

test("search finds a name across the scene", async ({ page }) => {
  await editor(page).click();

  await page.keyboard.press("ControlOrMeta+f");
  await page.getByRole("button", { name: "Sök i hela boken" }).click();
  await page.getByRole("textbox", { name: "Sök" }).fill("Elin");

  await expect(page.getByText(/^\d+ träffar$/)).toBeVisible();
  await page.getByRole("textbox", { name: "Sök" }).press("Enter");
  await expect(page.getByText(/^1 av \d+$/)).toBeVisible();
  await page.getByRole("button", { name: "Stäng sökning" }).click();
  await expect(page.getByRole("search")).toBeHidden();
});

test("across the book the matches are listed by scene, and one opens its scene", async ({
  page,
}) => {
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+f");
  await page.keyboard.type("Elin");

  const hits = page.getByRole("list", { name: "Träffar i boken" }).getByRole("listitem");
  await expect(hits).not.toHaveCount(0);
  await hits.filter({ hasText: "· Isen" }).click();

  await expect(editor(page)).toContainText("Isen bar.");
});

test("a status chip narrows the manuscript's matches to scenes in that step", async ({ page }) => {
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+f");
  await page.keyboard.type("Elin");

  await page
    .getByRole("group", { name: "Bara scener med" })
    .getByRole("button", { name: "Redigering" })
    .click();

  const hits = page.getByRole("list", { name: "Träffar i boken" }).getByRole("listitem");
  await expect(hits).toHaveCount(1);
  await expect(hits).toContainText("Köket");
});

test("the notes' text is searched from the start, and the hit says the note's sort", async ({
  page,
}) => {
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+f");
  await page.keyboard.type("Trettioåtta");

  const hits = page.getByRole("list", { name: "Träffar i boken" }).getByRole("listitem");
  await expect(hits).toHaveCount(1);
  await expect(hits).toContainText("Personer · Elin");
});

test("Ersätt replaces the next match at the first click", async ({ page }) => {
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+Home");
  await page.keyboard.press("ControlOrMeta+f");
  await page.getByRole("textbox", { name: "Sök" }).fill("Elin");
  await page.getByRole("textbox", { name: "Ersätt med" }).fill("Elina");
  await expect(page.getByText(/^\d+ träffar$/)).toBeVisible();

  await page.getByRole("button", { name: "Ersätt", exact: true }).click();

  await expect(editor(page)).toContainText("Elina");
});

test("Ersätt replaces at the first click also with the cursor after the scene's last match", async ({
  page,
}) => {
  await cursorAtSceneEnd(page);
  await page.keyboard.press("ControlOrMeta+f");
  await page.getByRole("textbox", { name: "Sök" }).fill("Elin");
  await page.getByRole("textbox", { name: "Ersätt med" }).fill("Elina");
  await expect(page.getByText(/^\d+ träffar$/)).toBeVisible();

  await page.getByRole("button", { name: "Ersätt", exact: true }).click();

  await expect(editor(page)).toContainText("när Elina kom in");
});

test("a double click on Ersätt does not replace in the scene the search is leaving", async ({
  page,
}) => {
  await cursorAtSceneEnd(page);
  await page.keyboard.press("ControlOrMeta+f");
  await page.getByRole("textbox", { name: "Sök" }).fill("Elin");
  await page.getByRole("textbox", { name: "Ersätt med" }).fill("Elina");
  await page.getByRole("textbox", { name: "Sök" }).press("Shift+Enter");
  await expect(page.getByText("2 av 8")).toBeVisible();

  await page.getByRole("button", { name: "Ersätt", exact: true }).evaluate((button) => {
    if (!(button instanceof HTMLElement)) return;
    button.click();
    button.click();
  });

  await expect(editor(page)).toContainText("Isen bar.");
  await treeRow(page, "Köket").click();
  await expect(editor(page)).toContainText("Kära Elina.");
  await expect(editor(page)).toContainText("när Elin kom in");
});

test("Ersätt says it changes the manuscript only, while the notes are searched too", async ({
  page,
}) => {
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+f");
  await page.getByRole("textbox", { name: "Ersätt med" }).fill("Elina");

  await expect(page.getByText("Ersätter i manuset, inte i anteckningar")).toBeVisible();
  await page.getByRole("button", { name: "Sök i hela boken" }).click();
  await expect(page.getByText("Ersätter i manuset, inte i anteckningar")).toBeHidden();
});

const LONG_NAME =
  "Den mycket långa anteckningen om vad som hände vid fyren den vintern då isen låg "
    .repeat(3)
    .trim();

for (const width of [1280, 390]) {
  test(`a long name in Ctrl+K stays on one line, ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.getByRole("button", { name: "+ Ny anteckning" }).click();
    const dialog = page.getByRole("dialog", { name: "Ny anteckning" });
    await dialog.getByRole("textbox", { name: "Namn" }).fill(LONG_NAME);
    await dialog.getByRole("button", { name: "Skapa" }).click();
    await page.keyboard.press("ControlOrMeta+k");
    await page.keyboard.type("Den mycket långa");

    const name = page
      .getByRole("option", { name: /Den mycket långa/ })
      .first()
      .locator(".palette-entry-name");
    const box = await name.boundingBox();
    expect(box?.height ?? Infinity).toBeLessThan(40);
    expect(box?.width ?? 0).toBeGreaterThan(100);
  });
}

test("a right-click on chosen words offers what to do with them, and Sök i boken looks for them", async ({
  page,
}) => {
  await selectFirstWord(page);
  await expect(page.getByRole("toolbar", { name: "Markering" })).toHaveCount(0);
  const word = await page.evaluate(() => {
    const box = getSelection()?.getRangeAt(0).getBoundingClientRect() ?? new DOMRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  });
  await page.mouse.click(word.x, word.y, { button: "right" });

  const menu = page.getByRole("menu", { name: "Text" });
  await expect(menu.getByRole("menuitem", { name: "Gör till anteckning" })).toBeVisible();
  await menu.getByRole("menuitem", { name: "Sök i boken" }).click();

  await expect(page.getByLabel("Sök", { exact: true })).toHaveValue("Brevet");
});
