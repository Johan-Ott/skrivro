import { appInfo } from "./appInfo.js";
import { browserStorage } from "./storage/browserStorage.js";

// A computer that is shut down with the app open never closes the app, so the update it fetched
// is not installed. The next start then installs it, before the writer has begun.

const key = () => `${appInfo().name.toLowerCase()}.waitingUpdate`;

/** The update is fetched but not installed yet. */
export const keepWaiting = (version: string) => browserStorage().setItem(key(), version);

/** Whether the last run left an update. True once, so an update that fails never restarts the
 * app over and over. */
export function takeWaiting() {
  const isWaiting = Boolean(browserStorage().getItem(key()));
  browserStorage().setItem(key(), "");
  return isWaiting;
}

/** Whether an earlier run left an update. A reload, as when the language is changed, belongs to
 * the same run and must not restart the app. */
export function isLeftFromLastRun(session: Pick<Storage, "getItem" | "setItem">) {
  const isReload = session.getItem(key()) !== null;
  session.setItem(key(), "started");
  return !isReload && takeWaiting();
}

const TOUCHES = ["keydown", "pointerdown"] as const;

/** Listens from now on; the answer says whether the writer has pressed or clicked anything. */
export function listenForTouch(target: Pick<EventTarget, "addEventListener">) {
  let isTouched = false;
  TOUCHES.forEach((touch) =>
    target.addEventListener(touch, () => (isTouched = true), { capture: true, once: true }),
  );
  return () => isTouched;
}
