// One sync at a time: a book left and opened again at once would otherwise sync twice together and
// send a new file up twice.
let queue: Promise<unknown> = Promise.resolve();

export function inSyncTurn<Result>(sync: () => Promise<Result>) {
  const turn = queue.then(sync, sync);
  queue = turn.catch(() => undefined);
  return turn;
}

const LONGEST_WAIT_MS = 10_000;

/** For what must not happen under a sync, such as removing the book's folder. */
export const syncsDone = (longestWait = LONGEST_WAIT_MS) =>
  Promise.race([queue, new Promise((done) => setTimeout(done, longestWait))]);
