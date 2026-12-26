import { useLayoutEffect, useState, type RefObject } from "react";
import type { Command, EditorState } from "prosemirror-state";
import {
  clearFormatting,
  insertSceneBreak,
  toggleStrike,
  toggleSubscript,
  toggleSuperscript,
} from "../editor/commands.js";
import { insertFootnote } from "../editor/footnoteEditing.js";
import { askForLink } from "../editor/linkEditing.js";
import { useMenuButton, type MenuItem } from "@llkit/Menu.js";
import { alignMenuItems, listMenuItems } from "./AlignButtons.js";
import type { FormatActions } from "./FormatButtons.js";
import { t } from "../i18n/i18n.js";

// ⋯ at the format row's end holds what is seldom used, and in a narrow window what does not
// fit, instead of it being cut off.

const MOST_FOLDED = 3;

/** How much of the row is folded away, 0 to 3: grown back as soon as there is room. Content
 *  that changes the row's length without changing its width is told by `content`. */
export function useFolding(row: RefObject<HTMLElement | null>, content = "") {
  const [folded, setFolded] = useState(0);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = row.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    observer.observe(element);
    return () => observer.disconnect();
  }, [row]);
  // Each new width or content starts unfolded and folds one step at a time, before anything is drawn.
  useLayoutEffect(() => setFolded(0), [width, content]);
  useLayoutEffect(() => {
    const element = row.current;
    if (element && element.scrollWidth > element.clientWidth && folded < MOST_FOLDED) {
      setFolded(folded + 1);
    }
  }, [row, folded, width, content]);
  return folded;
}

type OverflowProps = FormatActions & {
  editorState: EditorState | null;
  run: (command: Command) => void;
  /** The lists, then the scene break and the comment, are folded away from the row. */
  hasLists: boolean;
  hasInserts: boolean;
};

/** A group of the menu starts with a line over it. */
const separated = (items: MenuItem[]) =>
  items.map((item, index) => ({ ...item, separatorBefore: index === 0 }));

const markItems = ({ run }: OverflowProps): MenuItem[] => [
  { label: t("Genomstruken"), shortcut: "Ctrl+Shift+X", onSelect: () => run(toggleStrike) },
  { label: t("Upphöjd"), onSelect: () => run(toggleSuperscript) },
  { label: t("Nedsänkt"), onSelect: () => run(toggleSubscript) },
  { label: t("Rensa formatering"), onSelect: () => run(clearFormatting) },
];

const insertItems = ({ run, onInsertPicture, hasInserts }: OverflowProps): MenuItem[] => [
  { label: t("Länk…"), onSelect: () => run(askForLink) },
  { label: t("Fotnot"), onSelect: () => run(insertFootnote) },
  ...(onInsertPicture ? [{ label: t("Bild…"), onSelect: onInsertPicture }] : []),
  ...(hasInserts ? [{ label: t("Scenbrytning"), onSelect: () => run(insertSceneBreak) }] : []),
];

const textItems = ({ onComment, onReadAloud, hasInserts }: OverflowProps): MenuItem[] => [
  ...(hasInserts ? [{ label: t("Lägg till kommentar"), onSelect: onComment }] : []),
  ...(onReadAloud ? [{ label: t("Läs upp"), onSelect: onReadAloud }] : []),
];

/** What is seldom used, always; the lists, the scene break and the comment once they are folded
 * away from the row. */
export function RowOverflow(props: OverflowProps) {
  const menu = useMenuButton(t("Mer"), [
    ...(props.hasLists ? listMenuItems(props.editorState, props.run) : []),
    ...alignMenuItems(props.editorState, props.run),
    ...separated(markItems(props)),
    ...separated(insertItems(props)),
    ...separated(textItems(props)),
  ]);
  return (
    <span className="bar-group">
      <button className="icon-button" aria-label={t("Mer")} title={t("Mer")} onClick={menu.open}>
        ⋯
      </button>
      {menu.menu}
    </span>
  );
}
