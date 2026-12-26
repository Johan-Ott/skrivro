import { useEffect, useRef } from "react";
import { errorLog } from "@llkit/errorLog.js";
import type { WriteGuard } from "../../sync/localSide.js";
import { hasUnsynced } from "../../sync/unsynced.js";
import { platform } from "../platform.js";
import { flushAllSaves } from "../saveGuard.js";
import { syncOnClosing } from "./closingSync.js";

type SyncFolders = (dirs: string[], guard: WriteGuard) => Promise<unknown>;

async function foldersToSend(dirs: string[]) {
  const isWaiting = await Promise.all(dirs.map((dir) => hasUnsynced(platform.fileSystem, dir)));
  return dirs.filter((_dir, index) => isWaiting[index]);
}

async function sendRest(
  send: { dirs: string[]; guard: WriteGuard; sync: SyncFolders },
  onStart = () => {},
) {
  if (navigator.onLine === false) return;
  try {
    await flushAllSaves();
    const dirs = await foldersToSend(send.dirs);
    if (dirs.length === 0) return;
    onStart();
    await send.sync(dirs, send.guard);
  } catch (error) {
    errorLog.record(`Synk när boken lämnas: ${String(error)}`);
  }
}

/** What was written since the last sync goes up as the book is left, by closing Skrivro, going to
 * the shelf or putting the app away, so the other device has it at once. */
export function useLeavingSync(
  { dirs, isOn }: { dirs: string[]; isOn: boolean },
  guard: WriteGuard,
  sync: SyncFolders,
) {
  const [bookDir] = dirs;
  const latest = useRef({ dirs, guard, sync });
  // After the cleanup below, which still finds the folders of the book being left.
  useEffect(() => void (latest.current = { dirs, guard, sync }));
  useEffect(() => {
    if (!isOn || !bookDir) return;
    const stopClosing = syncOnClosing((onStart) => sendRest(latest.current, onStart));
    const onHide = () => document.hidden && void sendRest(latest.current);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      stopClosing();
      document.removeEventListener("visibilitychange", onHide);
      void sendRest(latest.current);
    };
  }, [isOn, bookDir]);
}
