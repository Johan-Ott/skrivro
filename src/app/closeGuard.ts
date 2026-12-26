type Flush = () => Promise<boolean>;
type GuardClose = (isSafeToClose: Flush) => () => void;

/** One listener on closing for everything that saves, so no write is cut off halfway. When all
 * of it is saved, `lastStep` runs right before the window closes. */
export function createCloseGuard(
  guardClose: GuardClose,
  lastStep: () => Promise<void> = async () => undefined,
) {
  const flushes = new Set<Flush>();
  let stopGuarding: (() => void) | null = null;
  const flushAll = async () =>
    (await Promise.all([...flushes].map((flush) => flush().catch(() => false)))).every(Boolean);
  const isSafeToClose = async () => {
    const isSaved = await flushAll();
    if (isSaved) await lastStep();
    return isSaved;
  };
  const register = (flush: Flush) => {
    flushes.add(flush);
    stopGuarding ??= guardClose(isSafeToClose);
    return () => {
      flushes.delete(flush);
      if (flushes.size > 0) return;
      stopGuarding?.();
      stopGuarding = null;
    };
  };
  return Object.assign(register, { flushAll });
}
