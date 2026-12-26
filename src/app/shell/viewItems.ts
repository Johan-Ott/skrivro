import type { MenuItem } from "@llkit/Menu.js";
import type { AppState } from "../App.js";
import { setSettingsOpen } from "../settingsPanel.js";
import { shortcutOf } from "../shortcuts.js";
import type { useNavigation } from "./useNavigation.js";
import { t } from "../../i18n/i18n.js";

export type Navigation = ReturnType<typeof useNavigation>;

const historyItems = (navigation: Navigation): MenuItem[] => [
  ...(navigation.canGoBack ? [{ label: t("Bakåt"), onSelect: navigation.back }] : []),
  ...(navigation.canGoForward ? [{ label: t("Framåt"), onSelect: navigation.forward }] : []),
];

/** Läsa och visa in the menu: how the open book is seen, and the way back to the text before. */
export function viewItems(app: AppState, navigation: Navigation): MenuItem[] {
  const { writingMode } = app;
  const look = { label: t("Skrivinställningar"), onSelect: () => setSettingsOpen(true) };
  return [
    {
      label: t("Läs som bok"),
      shortcut: shortcutOf("read"),
      onSelect: () => writingMode.read(null),
    },
    ...(writingMode.view === "skriv" ? [look] : []),
    ...historyItems(navigation).map((item, index) => ({ ...item, separatorBefore: index === 0 })),
  ];
}
