import { describe, expect, it, vi } from "vitest";
import { computerUpdate } from "../llkit/platform/computerUpdate";

const installer = (download = vi.fn(() => Promise.resolve())) => ({
  version: "2.0.0",
  download,
  install: vi.fn(() => Promise.resolve()),
});

const restart = () => Promise.resolve();

describe("computerUpdate", () => {
  it("does not start the app again when it is installed on closing", async () => {
    const update = installer();

    await computerUpdate(update, restart).installOnClose?.();

    expect(update.install).toHaveBeenCalledWith({ restartAfterInstall: false });
  });

  it("downloads once when the writer asks for it while it is being fetched", async () => {
    const update = installer();
    const found = computerUpdate(update, restart);

    void found.prepare?.();
    await found.install();

    expect(update.download).toHaveBeenCalledTimes(1);
    expect(update.install).toHaveBeenCalledWith();
  });

  it("downloads again after a failure", async () => {
    const download = vi.fn(() => Promise.resolve()).mockRejectedValueOnce(new Error("offline"));
    const update = installer(download);
    const found = computerUpdate(update, restart);

    await expect(found.prepare?.()).rejects.toThrow("offline");
    await found.install();

    expect(download).toHaveBeenCalledTimes(2);
    expect(update.install).toHaveBeenCalledTimes(1);
  });
});
