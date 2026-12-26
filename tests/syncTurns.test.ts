import { describe, expect, it } from "vitest";
import { inSyncTurn, syncsDone } from "../src/app/sync/syncTurns";

describe("inSyncTurn", () => {
  it("starts the next sync only when the one before is done, also when that failed", async () => {
    const log: string[] = [];
    const first = inSyncTurn(async () => {
      await new Promise((done) => setTimeout(done, 10));
      log.push("first");
      throw new Error("offline");
    });
    const second = inSyncTurn(() => Promise.resolve(log.push("second")));

    await expect(first).rejects.toThrow("offline");
    await second;

    expect(log).toEqual(["first", "second"]);
  });
});

describe("syncsDone", () => {
  it("does not wait forever for a sync that hangs", async () => {
    void inSyncTurn(() => new Promise(() => undefined));

    await expect(syncsDone(5)).resolves.toBeUndefined();
  });
});
