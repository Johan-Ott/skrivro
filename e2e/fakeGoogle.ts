import type { Page } from "@playwright/test";
import type { platform as appPlatform } from "../src/app/platform";

/** The files sent to the page's Drive, by name, in the order they came. */
export const sentToDrive = (page: Page) =>
  page.evaluate(() => (window as unknown as { sentToDrive: string[] }).sentToDrive);

/** Signs the page in to a Google Drive that lives in the page; the browser version has none.
 * With `status` every call is answered with that error instead. */
export async function signInToFakeGoogle(page: Page, status?: number) {
  await page.addInitScript(() => {
    const preferences = { isOnboardingDone: true, isDriveSyncOn: true };
    localStorage.setItem("skrivro.app", JSON.stringify(preferences));
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.evaluate(async (status) => {
    // The page's own module, as the dev server serves it to the app.
    const url = "/src/app/platform.ts";
    const { platform } = (await import(url)) as { platform: typeof appPlatform };
    type File = { id: string; name: string; mimeType?: string; version: string; parents: string[] };
    const files: File[] = [];
    const sent: string[] = [];
    Object.assign(window, { sentToDrive: sent });
    const found = (query: string) => {
      const parent = /'([^']*)' in parents/.exec(query)?.[1] ?? "";
      const name = /name='([^']*)'/.exec(query)?.[1];
      return files.filter(
        (file) => file.parents.includes(parent) && (name === undefined || file.name === name),
      );
    };
    const make = async (body: BodyInit | null | undefined) => {
      const text = body instanceof Blob ? await body.text() : String(body);
      const metadata = JSON.parse(/\{.*\}/.exec(text)?.[0] ?? "{}") as Omit<File, "id" | "version">;
      const file = { ...metadata, id: `id${files.length}`, version: "1" };
      files.push(file);
      return file;
    };
    const change = (address: string, isUpload: boolean) => {
      const file = files.find(({ id }) => address.includes(`/${id}?`));
      if (file && isUpload) {
        file.version = String(Number(file.version) + 1);
        sent.push(file.name);
      }
      return file ?? {};
    };
    const answer = async (address: string, init?: RequestInit) => {
      const query = new URL(address).searchParams.get("q");
      if (query) return { files: found(query) };
      if (init?.method !== "POST") return change(address, init?.method === "PATCH");
      const file = await make(init.body);
      if (!file.mimeType) sent.push(file.name);
      return file;
    };
    platform.googleSignIn = {
      connect: () => Promise.resolve(),
      accessToken: () => Promise.resolve("key"),
      disconnect: () => Promise.resolve(),
      fetch: async (address, init) =>
        new Response(JSON.stringify(await answer(String(address), init)), {
          status: status ?? 200,
        }),
    };
  }, status);
  await page.getByRole("button", { name: "Prova exempelboken" }).click();
}
