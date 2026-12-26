import { isTempFile } from "@llkit/storage/atomicWrite.js";
import { DOWNLOAD_SUFFIX } from "./localSide.js";
import { SYNC_LOG } from "./syncLog.js";
import { STATE_FILE } from "./syncState.js";

// A conflict copy stays on the device where it was made, so resolving it is not undone by a sync.
const CONFLICT_COPY = / \(Drive \d{4}-\d\d-\d\d\)/;

/** The files in a book's folder that never go to Drive. */
export const isLeftOut = (path: string) =>
  path === STATE_FILE ||
  path === SYNC_LOG ||
  isTempFile(path) ||
  path.endsWith(DOWNLOAD_SUFFIX) ||
  CONFLICT_COPY.test(path);
