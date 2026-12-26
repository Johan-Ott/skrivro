import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AppUpdate, BasePlatform } from "../llkit/platform/types";

const fakeUpdate = (version: string, changed: Partial<AppUpdate> = {}) => ({
  version,
  install: vi.fn(() => Promise.resolve()),
  prepare: vi.fn(() => Promise.resolve()),
  installOnClose: vi.fn(() => Promise.resolve()),
  ...changed,
});

// The store lives as long as the app, so each test starts the app anew.
async function startWith(checkForUpdate: () => Promise<AppUpdate | null>) {
  vi.resetModules();
  const { provideDevice } = await import("../llkit/platform/device");
  const { provideAppName } = await import("../llkit/appInfo");
  provideAppName("Skrivro");
  provideDevice({ checkForUpdate } as BasePlatform);
  return import("../llkit/updates");
}

describe("an update on a computer", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("is fetched when it is found and installed when the app closes", async () => {
    const update = fakeUpdate("2.0.0");
    const app = await startWith(() => Promise.resolve(update));

    await app.checkForUpdates();
    await app.installBeforeClosing();

    expect(update.prepare).toHaveBeenCalledTimes(1);
    expect(update.installOnClose).toHaveBeenCalledTimes(1);
    expect(update.install).not.toHaveBeenCalled();
  });

  it("is not installed on closing before all of it is fetched", async () => {
    const update = fakeUpdate("2.0.0", { prepare: () => new Promise(() => undefined) });
    const app = await startWith(() => Promise.resolve(update));

    void app.checkForUpdates();
    await Promise.resolve();
    await app.installBeforeClosing();

    expect(update.installOnClose).not.toHaveBeenCalled();
  });

  it("is fetched once though it is found again", async () => {
    const found = [fakeUpdate("2.0.0"), fakeUpdate("2.0.0")];
    const [first, second] = found;
    const app = await startWith(() => Promise.resolve(found.shift() ?? null));

    await app.checkForUpdates();
    await app.checkForUpdates();
    await app.installBeforeClosing();

    expect(second?.prepare).not.toHaveBeenCalled();
    expect(first?.installOnClose).toHaveBeenCalledTimes(1);
  });

  it("gives way to a newer one", async () => {
    const found = [fakeUpdate("2.0.0"), fakeUpdate("2.1.0")];
    const [first, second] = found;
    const app = await startWith(() => Promise.resolve(found.shift() ?? null));

    await app.checkForUpdates();
    await app.checkForUpdates();
    await app.installBeforeClosing();

    expect(first?.installOnClose).not.toHaveBeenCalled();
    expect(second?.installOnClose).toHaveBeenCalledTimes(1);
  });

  it("asks to be tried again when it could not be fetched", async () => {
    const update = fakeUpdate("2.0.0", { prepare: () => Promise.reject(new Error("offline")) });
    const app = await startWith(() => Promise.resolve(update));

    expect(await app.checkForUpdates()).toBe(false);
  });

  it("lets the app close when the installer does not start", async () => {
    const installOnClose = () => Promise.reject(new Error("blocked"));
    const app = await startWith(() => Promise.resolve(fakeUpdate("2.0.0", { installOnClose })));
    await app.checkForUpdates();

    await expect(app.installBeforeClosing()).resolves.toBeUndefined();
  });

  it("is still held when a later check fails", async () => {
    const update = fakeUpdate("2.0.0");
    const checks = [() => Promise.resolve(update), () => Promise.reject(new Error("offline"))];
    const app = await startWith(() => checks.shift()?.() ?? Promise.resolve(null));

    await app.checkForUpdates();
    await app.checkForUpdates();
    await app.installBeforeClosing();

    expect(update.installOnClose).toHaveBeenCalledTimes(1);
  });
});
