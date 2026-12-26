import { installBeforeClosing } from "@llkit/updates.js";
import { createCloseGuard } from "./closeGuard.js";
import { syncBeforeClosing } from "./sync/closingSync.js";
import { platform } from "./platform.js";

/** The one guard of everything that is written a moment after it is changed. Once all of it is
 * saved the open book syncs, and an update that waits is installed. */
export const saveGuard = createCloseGuard(
  (isSafeToClose) => platform.guardClose(isSafeToClose),
  async () => {
    await syncBeforeClosing();
    await installBeforeClosing();
  },
);

/** Everything waiting to be written is written now, as before another text is opened. */
export const flushAllSaves = () => saveGuard.flushAll();

// The Android app calls this from onPause (MainActivity.kt), when the page may not get to say it
// was hidden before the system ends the app.
if (typeof window !== "undefined") {
  (window as { skrivroSavePending?: () => void }).skrivroSavePending = () => void flushAllSaves();
}
