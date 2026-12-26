import { describe, expect, it } from "vitest";
import { syncProject } from "../src/sync/driveSync";
import { hasUnsynced } from "../src/sync/unsynced";
import { BOOK, twoDevices } from "./fakeDrive";

const NOW = Date.parse("2026-10-04T12:00:00Z");

async function syncedComputer() {
  const { cloud, computer } = twoDevices();
  await syncProject(computer, cloud.drive, BOOK, { now: NOW });
  return computer;
}

describe("hasUnsynced", () => {
  it("is false right after a sync", async () => {
    const computer = await syncedComputer();

    expect(await hasUnsynced(computer, BOOK)).toBe(false);
  });

  it("is true when a scene was written since the sync", async () => {
    const computer = await syncedComputer();

    await computer.writeText(`${BOOK}/scenes/S1.md`, "Brevet var borta.");

    expect(await hasUnsynced(computer, BOOK)).toBe(true);
  });

  it("is true when a scene was added or removed since the sync", async () => {
    const added = await syncedComputer();
    const removed = await syncedComputer();

    await added.writeText(`${BOOK}/scenes/S2.md`, "Ny.");
    await removed.rename(`${BOOK}/scenes/S1.md`, "/annanstans.md");

    expect(await hasUnsynced(added, BOOK)).toBe(true);
    expect(await hasUnsynced(removed, BOOK)).toBe(true);
  });

  it("does not count a conflict copy, which never goes to Drive", async () => {
    const computer = await syncedComputer();

    await computer.writeText(`${BOOK}/scenes/S1 (Drive 2026-10-04).md`, "Från telefonen.");

    expect(await hasUnsynced(computer, BOOK)).toBe(false);
  });
});
