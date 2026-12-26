import { relaunch } from "@tauri-apps/plugin-process";
import { check, type Update } from "@tauri-apps/plugin-updater";
import type { AppUpdate } from "./types.js";

// A computer's update: a signed installer, fetched in the background and run when the app closes,
// or at once when the writer asks for it.

const CHECK_TIMEOUT = 30_000;
const DOWNLOAD_TIMEOUT = 10 * 60_000;

type OnProgress = (share: number) => void;
type Installer = Pick<Update, "version" | "body" | "download" | "install">;

async function download(update: Installer, onProgress: OnProgress) {
  let size = 0;
  let done = 0;
  await update.download(
    (event) => {
      if (event.event === "Started") size = event.data.contentLength ?? 0;
      if (event.event === "Progress") done += event.data.chunkLength;
      if (size > 0) onProgress(Math.min(done / size, 1));
    },
    { timeout: DOWNLOAD_TIMEOUT },
  );
}

/** One download however many ask for it, and a new one after a failure. */
function downloadOnce(update: Installer) {
  let current: Promise<void> | null = null;
  let report: OnProgress = () => undefined;
  return (onProgress?: OnProgress) => {
    report = onProgress ?? report;
    current ??= download(update, (share) => report(share)).catch((error: unknown) => {
      current = null;
      throw error;
    });
    return current;
  };
}

/** Windows ends the app as the installer starts; a Mac is started again by hand. */
export function computerUpdate(update: Installer, restart: () => Promise<void>): AppUpdate {
  const fetchInstaller = downloadOnce(update);
  return {
    version: update.version,
    ...(update.body ? { notes: update.body } : {}),
    prepare: () => fetchInstaller(),
    installOnClose: () => update.install({ restartAfterInstall: false }),
    install: async (onProgress) => {
      await fetchInstaller(onProgress);
      await update.install();
      await restart();
    },
  };
}

export async function checkForComputerUpdate() {
  const update = await check({ timeout: CHECK_TIMEOUT });
  return update && computerUpdate(update, relaunch);
}
