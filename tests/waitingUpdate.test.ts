import { describe, expect, it, vi } from "vitest";
import { provideAppName } from "../llkit/appInfo";
import { keepWaiting, listenForTouch, takeWaiting } from "../llkit/waitingUpdate";

provideAppName("Skrivro");

// The tests run outside a browser, so the mark goes to a stand-in for localStorage.
const kept = new Map<string, string>();
vi.stubGlobal("window", {
  localStorage: {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  },
});

describe("an update the last run did not install", () => {
  it("is taken once, so a failing update never restarts the app over and over", () => {
    keepWaiting("2.0.0");

    expect(takeWaiting()).toBe(true);
    expect(takeWaiting()).toBe(false);
  });

  it("waits when the writer has begun", () => {
    const page = new EventTarget();
    const isTouched = listenForTouch(page);

    expect(isTouched()).toBe(false);
    page.dispatchEvent(new Event("keydown"));

    expect(isTouched()).toBe(true);
  });
});
