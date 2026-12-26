import { newsLabel, openNews } from "../WhatsNew.js";
import { openPacks } from "../packs/PackList.js";
import type { MenuItem } from "@llkit/Menu.js";
import { checkForUpdates } from "@llkit/updates.js";
import { restartGuide } from "../guide/guide.js";
import { discordItem } from "./discord.js";
import { shortcutOf } from "../shortcuts.js";
import { t } from "../../i18n/i18n.js";

export interface AppMenuActions {
  showShelf: () => void;
  newProject: () => void;
  openFolder: () => void;
  /** Null when no text is open, or on the bookshelf. */
  showVersions: (() => void) | null;
  /** Null on the bookshelf, where there is no book to pack. */
  exportZip: (() => void) | null;
  /** Null on the bookshelf, where there is no book to read changes into. */
  importRevision: (() => void) | null;
  /** Skicka till redaktör and Läsarexemplar; empty on the bookshelf. */
  sharing: MenuItem[];
  /** Null where Skrivro keeps no copies, as in the browser. */
  showBackups: (() => void) | null;
  /** Ways to see the open book, and back to where the writer was; empty on the bookshelf. */
  view: MenuItem[];
  /** Null on the bookshelf, where the writer's picture opens the profile. */
  openProfile: (() => void) | null;
  /** The book's own: Tema, Serie and Mallar och bitar; empty on the bookshelf. */
  book: MenuItem[];
  openSettings: () => void;
  openShortcuts: () => void;
  openAbout: () => void;
  sendFeedback: () => void;
}

// What only a book has, shown when there is one.
type BookAction = "showVersions" | "exportZip" | "importRevision" | "showBackups";
const BOOK_ITEMS: [BookAction, string][] = [
  ["showVersions", t("Versioner av den här texten")],
  ["exportZip", t("Exportera allt som zip")],
  ["importRevision", t("Läs in kommenterad Word-fil…")],
  ["showBackups", t("Säkerhetskopior…")],
];

/** Nytt i Skrivro, whether or not there is something unread. */
export const newsItem = (): MenuItem => ({ label: newsLabel(), onSelect: openNews });

/** A row that opens its items beside it; none when it has nothing to hold. */
export const group = (label: string, items: MenuItem[], separatorBefore = false): MenuItem[] =>
  items.length > 0 ? [{ label, submenu: items, separatorBefore }] : [];

// The Store updates its own build, so that build has nothing to look for.
const updateItem: MenuItem[] = __STORE__
  ? []
  : [{ label: t("Sök efter uppdateringar…"), onSelect: () => void checkForUpdates(true) }];

/** Hjälp, feedback, Discord and updates: the same under Hjälp on the computer and the phone. */
export const helpItems = (help: MenuItem, sendFeedback: () => void): MenuItem[] => [
  help,
  { label: t("Visa guiden igen"), onSelect: restartGuide },
  { label: t("Skicka feedback…"), onSelect: sendFeedback },
  discordItem(),
  ...updateItem,
];

const bookItem = (actions: AppMenuActions, key: BookAction): MenuItem[] => {
  const onSelect = actions[key];
  const label = BOOK_ITEMS.find(([item]) => item === key)?.[1] ?? "";
  return onSelect ? [{ label, onSelect }] : [];
};

// Sharing is for a book; the shelf still has Säkerhetskopior.
const bookGroups = (actions: AppMenuActions): MenuItem[] => [
  ...group(
    t("Dela och samarbeta"),
    [...actions.sharing, ...bookItem(actions, "importRevision")],
    true,
  ),
  ...group(t("Kopior och export"), [
    ...bookItem(actions, "showVersions"),
    ...bookItem(actions, "exportZip"),
    ...bookItem(actions, "showBackups"),
  ]),
];

/** Hjälp on a computer: a row in the menu, and the top bar's help button. */
export function helpMenu(actions: AppMenuActions): MenuItem[] {
  const help = {
    label: t("Hjälp och kortkommandon"),
    shortcut: "?",
    onSelect: actions.openShortcuts,
  };
  const about = { label: t("Om Skrivro"), separatorBefore: true, onSelect: actions.openAbout };
  return [...helpItems(help, actions.sendFeedback), newsItem(), about];
}

const profileItem = ({ openProfile }: AppMenuActions): MenuItem[] =>
  openProfile ? [{ label: t("Din profil…"), onSelect: openProfile }] : [];

/** The one menu on a computer: the books, what the open one holds, and Skrivro itself. */
export function appMenu(actions: AppMenuActions): MenuItem[] {
  return [
    { label: t("Bokhylla"), shortcut: shortcutOf("shelf"), onSelect: actions.showShelf },
    { label: t("Ny bok"), shortcut: shortcutOf("newBook"), onSelect: actions.newProject },
    { label: t("Öppna bok…"), onSelect: actions.openFolder },
    ...group(t("Läsa och visa"), actions.view, true),
    ...group(t("Boken"), actions.book),
    ...bookGroups(actions),
    { label: t("Genrepaket…"), separatorBefore: true, onSelect: () => openPacks() },
    ...profileItem(actions),
    {
      label: t("Inställningar"),
      shortcut: shortcutOf("settings"),
      onSelect: actions.openSettings,
    },
    ...group(t("Hjälp"), helpMenu(actions)),
  ];
}

// A phone has no folders to pick and no shortcuts, so its menu is short.
export const phoneShelfMenu = (actions: AppMenuActions): MenuItem[] => [
  ...(actions.showBackups ? [{ label: t("Säkerhetskopior…"), onSelect: actions.showBackups }] : []),
  { label: t("Inställningar"), onSelect: actions.openSettings },
  { label: t("Genrepaket…"), onSelect: () => openPacks() },
  { label: t("Hjälp"), onSelect: actions.openShortcuts },
  newsItem(),
  { label: t("Skicka feedback…"), onSelect: actions.sendFeedback },
  discordItem(),
  ...updateItem,
];
