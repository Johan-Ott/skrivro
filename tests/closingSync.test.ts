import { describe, expect, it } from "vitest";
import { isSyncingToClose, syncBeforeClosing, syncOnClosing } from "../src/app/sync/closingSync";

describe("syncBeforeClosing", () => {
  it("waits for the open book's sync, and says so while it runs", async () => {
    const seen: boolean[] = [];
    const stop = syncOnClosing(async (onStart) => {
      onStart();
      await Promise.resolve();
      seen.push(isSyncingToClose.get());
    });

    await syncBeforeClosing();
    stop();

    expect(seen).toEqual([true]);
    expect(isSyncingToClose.get()).toBe(false);
  });

  it("lets the window close when the sync takes too long or fails", async () => {
    const stopSlow = syncOnClosing(() => new Promise(() => undefined));
    await syncBeforeClosing(5);
    stopSlow();
    const stopFailing = syncOnClosing(() => Promise.reject(new Error("offline")));
    await syncBeforeClosing();
    stopFailing();

    expect(isSyncingToClose.get()).toBe(false);
  });

  it("does nothing once the book has been left", async () => {
    let runs = 0;
    const stop = syncOnClosing(() => Promise.resolve(void runs++));

    stop();
    await syncBeforeClosing();

    expect(runs).toBe(0);
  });
});
