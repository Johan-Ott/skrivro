import { createStore } from "@llkit/store.js";
import { DriveError } from "../../sync/googleDrive.js";
import { t } from "../../i18n/i18n.js";

/** What the writer is told outside Inställningar: sign in again, or that Drive is not reached. */
export type SyncTrouble = "signIn" | "unreached" | null;

/** Read by the notices beside the book, which lie far from where the sync runs. */
export const syncTrouble = createStore<SyncTrouble>(null);

// A network that is away for a moment is no trouble; three syncs in a row are a quarter of an hour.
const FAILURES_IN_A_ROW = 3;

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Google no longer lets Skrivro in, so waiting does not help. */
export const isSignInGone = (error: unknown) =>
  (error instanceof DriveError && error.status === 401) ||
  ["invalid_grant", t("Inte inloggad")].includes(messageOf(error));

export function troubleAfter(error: unknown, failuresInARow: number): SyncTrouble {
  if (isSignInGone(error)) return "signIn";
  return failuresInARow >= FAILURES_IN_A_ROW ? "unreached" : null;
}

/** Drive's own answer is JSON for programs, so only its number is shown. */
export function failureMessage(error: unknown) {
  if (isSignInGone(error)) return t("Logga in på Google igen");
  if (error instanceof DriveError)
    return t("Google Drive svarade med fel {status}. Skrivro försöker igen.", {
      status: error.status,
    });
  return messageOf(error);
}
