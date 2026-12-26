import type { FileSystem } from "@llkit/storage/fileSystem.js";
import { filesIn } from "../storage/folderFiles.js";
import { hashOf } from "./localSide.js";
import { isLeftOut } from "./syncedPaths.js";
import { readState } from "./syncState.js";

/** Something in the book was written, added or removed here since its last sync. */
export async function hasUnsynced(fileSystem: FileSystem, dir: string) {
  const { files: synced } = await readState(fileSystem, dir);
  const local = await filesIn(fileSystem, dir);
  if (Object.keys(synced).some((path) => !local.has(path))) return true;
  for (const [path, bytes] of local) {
    if (!isLeftOut(path) && synced[path]?.hash !== (await hashOf(bytes))) return true;
  }
  return false;
}
