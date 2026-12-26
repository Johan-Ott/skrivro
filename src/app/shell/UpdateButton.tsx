import { showUpdate, useUpdates } from "@llkit/updates.js";
import { t } from "../../i18n/i18n.js";
import { UpdateIcon } from "./icons.js";

/** Shown only when a newer Skrivro exists: what it brings, and a restart into it now. */
export function UpdateButton() {
  const { update } = useUpdates();
  if (!update) return null;
  return (
    <button
      aria-label={t("Uppdatera")}
      className="button primary small update-button"
      title={t("Skrivro {version} finns", { version: update.version })}
      onClick={showUpdate}
    >
      <UpdateIcon />
      <span>{t("Uppdatera")}</span>
    </button>
  );
}
