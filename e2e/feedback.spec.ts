import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openExample } from "./helpers";

const { version: VERSION } = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8")) as {
  version: string;
};

// The mail link is caught before any mail program opens, so no real message is ever written.
async function openFeedback(page: Page) {
  await page.addInitScript(() => {
    window.open = (url) => {
      (window as unknown as { openedMail: string }).openedMail = String(url);
      return null;
    };
  });
  await openExample(page);
  await page.getByRole("button", { name: "Meny", exact: true }).click();
  await page.getByRole("menuitem", { name: "Hjälp" }).click();
  await page.getByRole("menuitem", { name: "Skicka feedback…" }).click();
  return page.getByRole("dialog", { name: "Skicka feedback" });
}

test("feedback opens a mail, and the report goes along only with something wrong", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const dialog = await openFeedback(page);

  await expect(dialog.getByText("Skicka med felrapporten")).toBeVisible();
  await dialog.getByRole("radio", { name: "En idé" }).click();
  await expect(dialog.getByText("Skicka med felrapporten")).toBeHidden();
  await dialog.getByLabel("Berätta").fill("Fler kapitelmallar som standard.");
  await dialog.getByRole("button", { name: "Skriv mejlet" }).click();

  await expect(dialog).toContainText("Tack för att du hör av dig");
  const opened = await page.evaluate(
    () => (window as unknown as { openedMail: string }).openedMail,
  );
  expect(opened).toMatch(/^mailto:johan\.lonelodge@gmail\.com\?subject=Skrivro/);
  expect(decodeURIComponent(opened)).toContain("Fler kapitelmallar som standard.");
});

test("the help button in the top bar leads to feedback, in a book and on the shelf", async ({
  page,
}) => {
  const help = page.getByRole("button", { name: "Hjälp och feedback" });
  const dialog = page.getByRole("dialog", { name: "Skicka feedback" });
  await openExample(page);

  await help.click();
  await page.getByRole("menuitem", { name: "Skicka feedback…" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Avbryt" }).click();
  await page.getByRole("button", { name: "Meny", exact: true }).click();
  await page.getByRole("menuitem", { name: "Bokhylla" }).click();
  await help.click();
  await page.getByRole("menuitem", { name: "Skicka feedback…" }).click();

  await expect(dialog).toBeVisible();
});

test("the help button opens Skrivro's Discord", async ({ page }) => {
  await page.addInitScript(() => {
    window.open = (url) => {
      (window as unknown as { openedLink: string }).openedLink = String(url);
      return null;
    };
  });
  await openExample(page);

  await page.getByRole("button", { name: "Hjälp och feedback" }).click();
  await page.getByRole("menuitem", { name: "Skrivro på Discord" }).click();

  const opened = await page.evaluate(
    () => (window as unknown as { openedLink: string }).openedLink,
  );
  expect(opened).toMatch(/^https:\/\/discord\.gg\/\w+$/);
});

test("the text is copied too, in case no mail program opens", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const dialog = await openFeedback(page);

  await dialog.getByLabel("Berätta").fill("Sidkartan visar fel sida.");
  await dialog.getByRole("button", { name: "Skriv mejlet" }).click();

  await expect(dialog).toContainText("texten kopierad");
  // Windows' clipboard ends lines with \r\n.
  const copied = await page.evaluate(async () =>
    (await navigator.clipboard.readText()).replace(/\r\n/g, "\n"),
  );
  expect(copied).toMatch(/^Sidkartan visar fel sida\.\n\n---\nSkrivro /);
});

// An update from an old version, with its notes kept as the updater keeps them. GitHub answers
// with `releases`, or not at all, so the tests never depend on what is published.
async function startUpdated(page: Page, releases?: object[]) {
  await page.route("https://api.github.com/**", (route) =>
    releases ? route.fulfill({ json: releases }) : route.abort(),
  );
  await page.addInitScript((version) => {
    if (sessionStorage.getItem("started")) return;
    localStorage.setItem("skrivro.app", JSON.stringify({ isOnboardingDone: true }));
    localStorage.setItem("skrivro.seenVersion", "0.0.1");
    localStorage.setItem(
      "skrivro.updateNotes",
      JSON.stringify({ version, notes: "* Tidslinje | Timeline" }),
    );
    sessionStorage.setItem("started", "yes");
  }, VERSION);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Prova exempelboken" })).toBeVisible();
}

const NEWS = `Nytt i Skrivro ${VERSION}`;

test("after an update nothing opens by itself, and the gift stays until the news is opened", async ({
  page,
}) => {
  await startUpdated(page);
  const icon = page.getByRole("button", { name: NEWS });
  const dot = icon.locator(".news-dot");
  const news = page.getByRole("dialog", { name: NEWS });

  await expect(dot).toBeVisible();
  await expect(news).toBeHidden();
  await page.reload();
  await expect(dot).toBeVisible();

  await icon.click();
  await expect(news).toContainText("Tidslinje");
  await expect(icon).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Hjälp" })).toBeVisible();
  await expect(icon).toHaveCount(0);
});

test("the news leads to feedback", async ({ page }) => {
  await startUpdated(page);

  await page.getByRole("button", { name: NEWS }).click();
  await page.getByRole("dialog", { name: NEWS }).getByRole("button", { name: "Tyck till" }).click();

  await expect(page.getByRole("dialog", { name: "Skicka feedback" })).toBeVisible();
});

test("the news of many versions scrolls, and the buttons stay in the window", async ({ page }) => {
  const body = Array.from(Array(80).keys(), (index) => `- Ändring ${index + 1}`).join("\n");
  await startUpdated(page, [{ tag_name: `v${VERSION}`, body }]);

  await page.getByRole("button", { name: NEWS }).click();
  const news = page.getByRole("dialog", { name: NEWS });

  await expect(news).toContainText("Ändring 80");
  await expect(news.getByText(NEWS)).toBeInViewport({ ratio: 1 });
  await expect(news.getByRole("button", { name: "Stäng" })).toBeInViewport({ ratio: 1 });
});

test("on a phone the news is in the menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await startUpdated(page);

  await page.getByRole("button", { name: "Meny", exact: true }).click();
  await page.getByRole("menuitem", { name: NEWS }).click();

  await expect(page.getByRole("dialog", { name: NEWS })).toContainText("Tidslinje");
});

test("after a crash with errors, the next start offers to send them, and sends nothing itself", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("crashed")) return;
    sessionStorage.setItem("crashed", "1");
    const entries = [{ time: 0, message: "Kunde inte spara Köket" }];
    localStorage.setItem("llkit.errors", JSON.stringify({ entries, isRunning: true }));
  });
  await openExample(page);
  const offer = page.getByRole("status").filter({ hasText: "stängdes oväntat" });
  await expect(offer).toBeVisible();

  await offer.getByRole("button", { name: "Skicka" }).click();

  const dialog = page.getByRole("dialog", { name: "Skicka feedback" });
  await dialog.getByText("Visa vad som skickas").click();
  await expect(dialog).toContainText("Kunde inte spara Köket");
});
