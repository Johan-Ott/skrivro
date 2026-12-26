import { expect, test, type Page } from "@playwright/test";

type Found = "update" | "nothing" | "offline";

// The browser version finds what the test says, and tells what was done with it.
async function startWith(page: Page, found: Found, isLeft = false) {
  await page.route("https://api.github.com/**", (route) => route.abort());
  await page.addInitScript(
    ([kind, left]) => {
      localStorage.setItem("skrivro.app", JSON.stringify({ isOnboardingDone: true }));
      if (left) localStorage.setItem("skrivro.waitingUpdate", "99.0.0");
      const done = (step: string) => {
        document.documentElement.dataset.update = step;
        return Promise.resolve();
      };
      const update = {
        version: "99.0.0",
        notes: "- Tidslinje",
        prepare: () => done("fetched"),
        installOnClose: () => done("installed on close"),
        install: () => done("installed"),
      };
      window.appTest = {
        findUpdate: () =>
          kind === "offline"
            ? Promise.reject(new Error("offline"))
            : Promise.resolve(kind === "update" ? update : null),
      };
    },
    [found, isLeft] as const,
  );
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Prova exempelboken" })).toBeVisible();
}

const askForUpdates = async (page: Page) => {
  await page.keyboard.press("Control+,");
  await page.getByRole("button", { name: "Om Skrivro" }).click();
  await page.getByRole("button", { name: "Sök efter uppdateringar" }).click();
};

test("a new version is fetched by itself and waits behind a button, with no popup", async ({
  page,
}) => {
  await startWith(page, "update");

  await expect(page.locator("html")).toHaveAttribute("data-update", "fetched");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.locator(".update-notice")).toBeHidden();

  await page.getByRole("button", { name: "Uppdatera", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Skrivro 99.0.0 finns" });
  await expect(dialog).toContainText("Tidslinje");
  await expect(dialog).toContainText("installeras av sig själv när du stänger Skrivro");
  await dialog.getByRole("button", { name: "Starta om och uppdatera" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-update", "installed");
});

test("an update the last run left is installed at the start", async ({ page }) => {
  await startWith(page, "update", true);

  await expect(page.locator("html")).toHaveAttribute("data-update", "installed");
});

test("without a network the search says so, and not that this is the newest", async ({ page }) => {
  await startWith(page, "offline");

  await askForUpdates(page);

  await expect(page.locator(".update-notice")).toContainText("Det gick inte att söka");
});

test("the newest version says that it is", async ({ page }) => {
  await startWith(page, "nothing");

  await askForUpdates(page);

  await expect(page.locator(".update-notice")).toContainText("Du har den senaste versionen");
});

test("the button fits the smallest window", async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 500 });
  await startWith(page, "update");
  await page.getByRole("button", { name: "Prova exempelboken" }).click();
  await expect(page.locator(".ProseMirror")).toBeVisible();

  await expect(page.getByRole("button", { name: "Uppdatera", exact: true })).toBeInViewport({
    ratio: 1,
  });
  const isOverflowing = await page
    .locator(".topbar")
    .evaluate((bar) => bar.scrollWidth > bar.clientWidth);
  expect(isOverflowing).toBe(false);
});

// The browser has no window buttons, so a box of their size stands in for Windows' three.
const addWindowButtons = (page: Page) =>
  page.locator(".topbar-end").evaluate((end) => {
    const buttons = document.createElement("span");
    buttons.className = "window-controls";
    buttons.innerHTML = '<button class="window-control"></button>'.repeat(3);
    end.append(buttons);
  });

for (const found of ["update", "nothing"] as const)
  test(`Windows' own buttons stay in the window at every width, with ${found} found`, async ({
    page,
  }) => {
    await startWith(page, found);
    await page.getByRole("button", { name: "Prova exempelboken" }).click();
    await expect(page.locator(".ProseMirror")).toBeVisible();
    await addWindowButtons(page);

    const cutOff: number[] = [];
    for (let width = 1341; width > 720; width -= 10) {
      await page.setViewportSize({ width, height: 600 });
      const bar = page.locator(".topbar");
      if (await bar.evaluate((box) => box.scrollWidth > box.clientWidth)) cutOff.push(width);
    }

    expect(cutOff).toEqual([]);
  });
