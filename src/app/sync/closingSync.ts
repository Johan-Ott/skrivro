import { createStore } from "@llkit/store.js";

type ClosingSync = (onStart: () => void) => Promise<void>;

/** True while the window waits for the last text to reach Drive. */
export const isSyncingToClose = createStore(false);

// Closing never waits longer than this; what is left goes up when the book is opened again.
const LONGEST_WAIT_MS = 8_000;

let closingSync: ClosingSync | null = null;

/** The open book's sync, run when everything is saved and the window is about to close. */
export function syncOnClosing(sync: ClosingSync) {
  closingSync = sync;
  return () => {
    if (closingSync === sync) closingSync = null;
  };
}

export async function syncBeforeClosing(longestWait = LONGEST_WAIT_MS) {
  if (!closingSync) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const waitedEnough = new Promise<void>((done) => (timer = setTimeout(done, longestWait)));
  const synced = closingSync(() => isSyncingToClose.set(true)).catch(() => undefined);
  await Promise.race([synced, waitedEnough]);
  clearTimeout(timer);
  isSyncingToClose.set(false);
}
