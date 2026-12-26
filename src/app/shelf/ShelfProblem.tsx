import { useEffect } from "react";
import { recordFailure } from "@llkit/errorLog.js";
import { describeSaveError } from "@llkit/storage/saveError.js";
import { createStore } from "@llkit/store.js";
import { failureReason } from "../SaveToast.js";
import { t } from "../../i18n/i18n.js";

/** What went wrong with a book on the shelf, until the toast is gone. */
const shelfProblem = createStore<{ message: string } | null>(null);

const TOAST_MS = 12000;

function show(error: unknown, sentence: (reason: string) => string) {
  const failure = describeSaveError(error);
  const reason = failure === "unknown" ? t("Försök igen.") : failureReason(failure);
  shelfProblem.set({ message: sentence(reason) });
}

/** Catch handlers that keep the error for the report and tell the writer about it. */
export function bookNotMade(error: unknown) {
  recordFailure("Boken kunde inte skapas")(error);
  show(error, (reason) => t("Boken kunde inte skapas. {reason}", { reason }));
}

export function bookNotRenamed(error: unknown) {
  recordFailure("Byt namn på boken")(error);
  show(error, (reason) => t("Boken kunde inte byta namn. {reason}", { reason }));
}

export function ShelfProblemToast() {
  const problem = shelfProblem.use();
  useEffect(() => {
    if (!problem) return;
    const timer = setTimeout(() => shelfProblem.set(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [problem]);
  if (!problem) return null;
  return (
    <div className="app-toasts">
      <div className="toast" role="alert">
        <span>{problem.message}</span>
      </div>
    </div>
  );
}
