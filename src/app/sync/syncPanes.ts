import type { AppState } from "../App.js";
import { ACCOUNT_TAB } from "../settings/SettingsDialog.js";

/** Where the sidebar's notices about the sync lead. */
export const syncPanes = ({ writingMode }: Pick<AppState, "writingMode">) => ({
  onShowSyncReview: () => writingMode.setView("synk"),
  onShowSyncSettings: () => writingMode.settingsDialog.open(ACCOUNT_TAB),
});
