import { describe, expect, it } from "vitest";
import { failureMessage, troubleAfter } from "../src/app/sync/syncFailure";
import { DriveError } from "../src/sync/googleDrive";

describe("troubleAfter", () => {
  it("asks for a new sign-in at once, since waiting does not help", () => {
    expect(troubleAfter(new DriveError(401, "{}"), 1)).toBe("signIn");
    expect(troubleAfter(new Error("invalid_grant"), 1)).toBe("signIn");
  });

  it("stays silent about a network that is away for a moment", () => {
    expect(troubleAfter(new Error("offline"), 2)).toBeNull();
    expect(troubleAfter(new Error("offline"), 3)).toBe("unreached");
  });
});

describe("failureMessage", () => {
  it("shows the number of Drive's answer and not its JSON", () => {
    const message = failureMessage(new DriveError(503, '{"error":{"code":503}}'));

    expect(message).toBe("Google Drive svarade med fel 503. Skrivro försöker igen.");
  });
});
