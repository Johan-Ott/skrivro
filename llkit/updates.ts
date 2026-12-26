import { errorLog } from "./errorLog.js";
import { createStore } from "./store.js";
import { device } from "./platform/device.js";
import type { AppUpdate } from "./platform/types.js";
import { keepWaiting, takeWaiting } from "./waitingUpdate.js";

// The update the app has found, shared by the top bar's button, the notice and the menus' Sök
// efter uppdateringar. A computer fetches it at once and installs it when the app closes.

interface Updates {
  update: AppUpdate | null;
  /** Fetched, so closing the app installs it. */
  isReady: boolean;
  /** The writer looks at what the update brings. */
  isShown: boolean;
  /** Put off on a phone, until the next start or a newer version. */
  isPutOff: boolean;
  /** Told only when asked by hand. */
  answer: "latest" | "failed" | null;
}

const NONE: Updates = {
  update: null,
  isReady: false,
  isShown: false,
  isPutOff: false,
  answer: null,
};

const updates = createStore(NONE);
const change = (changed: Partial<Updates>) => updates.set({ ...updates.get(), ...changed });

// Once each: a computer without a network fails at every try, and would fill the error report.
const recorded = new Set<string>();

function recordOnce(error: unknown) {
  const message = `Uppdatering: ${error instanceof Error ? error.message : String(error)}`;
  if (recorded.has(message)) return;
  recorded.add(message);
  errorLog.record(message);
}

// The same version found again is the one already held, which may be fetched.
function hold(found: AppUpdate | null, isAsked: boolean) {
  if (!found) return updates.set({ ...NONE, answer: isAsked ? "latest" : null });
  const isHeld = updates.get().update?.version === found.version;
  if (!isHeld) updates.set({ ...NONE, update: found });
  if (isAsked) change({ isShown: true });
}

async function prepare() {
  const { update, isReady } = updates.get();
  if (!update?.prepare || isReady) return;
  await update.prepare();
  if (updates.get().update !== update) return;
  keepWaiting(update.version);
  change({ isReady: true });
}

/** False when it could not look or fetch, so it is worth trying again soon. Asked by hand it
 * always answers. */
export async function checkForUpdates(isAsked = false) {
  try {
    hold(await device().checkForUpdate(), isAsked);
  } catch (error) {
    recordOnce(error);
    if (isAsked) change(updates.get().update ? { isShown: true } : { answer: "failed" });
    return false;
  }
  return prepare().then(
    () => true,
    (error: unknown) => (recordOnce(error), false),
  );
}

// The installer ends the app without the page being told, which the next start would take for a
// crash. A waiting update is taken, so the start after a failure does not try at once again.
async function runInstaller(install: () => Promise<void>) {
  takeWaiting();
  errorLog.setRunning(false);
  try {
    await install();
    return true;
  } catch (error) {
    errorLog.setRunning(true);
    recordOnce(error);
    return false;
  }
}

/** The last thing before the app closes. A failure is kept for the report and never stops it. */
export async function installBeforeClosing() {
  const { update, isReady } = updates.get();
  if (isReady && update?.installOnClose) await runInstaller(update.installOnClose);
}

/** Fetches the rest if needed, installs and restarts; false when it failed. */
export const installNow = (update: AppUpdate, onProgress?: (share: number) => void) =>
  runInstaller(() => update.install(onProgress));

export const showUpdate = () => change({ isShown: true });
export const hideUpdate = () => change({ isShown: false });
export const putOffUpdate = () => change({ isPutOff: true, isShown: false });
export const forgetAnswer = () => change({ answer: null });

export const useUpdates = updates.use;
