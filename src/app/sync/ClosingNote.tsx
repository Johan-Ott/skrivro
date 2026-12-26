import { t } from "../../i18n/i18n.js";
import { isSyncingToClose } from "./closingSync.js";

/** Why the window is still here a moment after it was closed. */
export function ClosingNote() {
  if (!isSyncingToClose.use()) return null;
  return (
    <div className="app-toasts">
      <div className="toast" role="status">
        <span>{t("Skickar det sista till Google Drive…")}</span>
      </div>
    </div>
  );
}
