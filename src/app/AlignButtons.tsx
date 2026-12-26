import type { Command, EditorState } from "prosemirror-state";
import type { ReactNode } from "react";
import type { MenuItem } from "@llkit/Menu.js";
import { currentStyle, setStyle } from "../editor/commands.js";
import { Icon } from "./shell/icons.js";
import { t } from "../i18n/i18n.js";

type Run = (command: Command) => void;

const BulletIcon = () => (
  <Icon size={16}>
    <path d="M9 7h11" />
    <path d="M9 12h11" />
    <path d="M9 17h11" />
    <circle cx="4.5" cy="7" r="0.8" />
    <circle cx="4.5" cy="12" r="0.8" />
    <circle cx="4.5" cy="17" r="0.8" />
  </Icon>
);

const NumberedIcon = () => (
  <Icon size={16}>
    <path d="M10 7h10" />
    <path d="M10 12h10" />
    <path d="M10 17h10" />
    <path d="M4 5.5 5.5 4.5v5" />
    <path d="M4 14.5c.5-1 2.5-1 2.5.3 0 1-2.5 1.7-2.5 3.2h2.5" />
  </Icon>
);

// Each a style around the paragraphs: chosen again, the paragraphs are plain text once more.
const LISTS: ["punktlista" | "numrerad", string, ReactNode][] = [
  ["punktlista", t("Punktlista"), <BulletIcon key="p" />],
  ["numrerad", t("Numrerad lista"), <NumberedIcon key="n" />],
];

// Vänster, centrerat and höger are the styles of those names; vänster leaves any other style be.
const ALIGNMENTS: ["vanster" | "centrerat" | "hoger", string][] = [
  ["vanster", t("Vänsterställt")],
  ["centrerat", t("Centrerat")],
  ["hoger", t("Högerställt")],
];

const currentOf = (editorState: EditorState | null) =>
  editorState ? currentStyle(editorState) : "brodtext";

const isAligned = (current: string, choice: string) =>
  choice === "vanster" ? current !== "centrerat" && current !== "hoger" : current === choice;

function align(current: string, choice: string, run: Run) {
  if (choice !== "vanster") return run(setStyle(choice as "centrerat" | "hoger"));
  if (current === "centrerat" || current === "hoger") run(setStyle("brodtext"));
}

const toggleStyle = (current: string, style: "punktlista" | "numrerad" | "indrag", run: Run) =>
  run(setStyle(current === style ? "brodtext" : style));

/** The lists as rows of a menu, for the format row's ⋯ in a narrow window. */
export function listMenuItems(editorState: EditorState | null, run: Run): MenuItem[] {
  const current = currentOf(editorState);
  return LISTS.map(([choice, label]) => ({
    label,
    isChecked: current === choice,
    onSelect: () => toggleStyle(current, choice, run),
  }));
}

/** Justering and Indrag, which are always in the format row's ⋯. */
export function alignMenuItems(editorState: EditorState | null, run: Run): MenuItem[] {
  const current = currentOf(editorState);
  const alignments = ALIGNMENTS.map(([choice, label]) => ({
    label,
    isChecked: isAligned(current, choice),
    onSelect: () => align(current, choice, run),
  }));
  return [
    { label: t("Justering"), submenu: alignments },
    {
      label: t("Indrag"),
      isChecked: current === "indrag",
      onSelect: () => toggleStyle(current, "indrag", run),
    },
  ];
}

export function ListButtons({ editorState, run }: { editorState: EditorState | null; run: Run }) {
  const current = currentOf(editorState);
  return (
    <span className="bar-group" role="group" aria-label={t("Listor")}>
      {LISTS.map(([choice, label, icon]) => (
        <button
          key={choice}
          className="icon-button"
          aria-label={label}
          title={label}
          aria-pressed={current === choice}
          onClick={() => toggleStyle(current, choice, run)}
        >
          {icon}
        </button>
      ))}
    </span>
  );
}
