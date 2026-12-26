import { redo, undo } from "prosemirror-history";
import { usePhone } from "./phone/usePhone.js";
import type { Command, EditorState } from "prosemirror-state";
import type { ReactNode } from "react";
import {
  insertSceneBreak,
  isMarkActive,
  toggleBold,
  toggleItalic,
  toggleUnderline,
  type TextMark,
} from "../editor/commands.js";
import { Icon } from "./shell/icons.js";
import { t } from "../i18n/i18n.js";

// The format row's buttons, shared by the row over a selection and the row fixed over the text.

type Run = (command: Command) => void;

export interface FormatActions {
  onComment: () => void;
  /** Left out where the computer has no voice. */
  onReadAloud?: (() => void) | undefined;
  /** Left out where no picture can be chosen. */
  onInsertPicture?: (() => void) | undefined;
}

// The mark, its name, its command, its keys and the letter on its button.
const MARKS: [TextMark, string, Command, string, string][] = [
  ["bold", t("Fetstil"), toggleBold, "Ctrl+B", "B"],
  ["italic", t("Kursiv"), toggleItalic, "Ctrl+I", "I"],
  ["underline", t("Understruken"), toggleUnderline, "Ctrl+U", "U"],
];

const ToolButton = (props: { label: string; onClick: () => void; children: ReactNode }) => (
  <button
    className="icon-button"
    aria-label={props.label}
    title={props.label}
    onClick={props.onClick}
  >
    {props.children}
  </button>
);

/** Fet, kursiv and understruken. */
export function MarkButtons(props: { editorState: EditorState | null; run: Run }) {
  const isPhone = usePhone();
  return (
    <span className="bar-group" role="group" aria-label={t("Tecken")}>
      {MARKS.map(([mark, label, command, keys, face]) => (
        <button
          key={mark}
          className={`icon-button ${mark}`}
          aria-label={label}
          title={isPhone ? label : `${label} (${keys})`}
          aria-pressed={props.editorState !== null && isMarkActive(props.editorState, mark)}
          onClick={() => props.run(command)}
        >
          {face}
        </button>
      ))}
    </span>
  );
}

const UndoIcon = () => (
  <Icon size={16}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h11a5 5 0 0 1 0 10h-3" />
  </Icon>
);

const RedoIcon = () => (
  <Icon size={16}>
    <path d="m15 14 5-5-5-5" />
    <path d="M20 9H9a5 5 0 0 0 0 10h3" />
  </Icon>
);

const CommentIcon = () => (
  <Icon size={16}>
    <path d="M4 5h16v11H9l-5 4z" />
  </Icon>
);

const SceneBreakIcon = () => (
  <Icon size={16}>
    <path d="M4 6h16" />
    <path d="M4 18h16" />
    <circle cx="7" cy="12" r="0.8" />
    <circle cx="12" cy="12" r="0.8" />
    <circle cx="17" cy="12" r="0.8" />
  </Icon>
);

/** Ångra and Gör om, at the start of the fixed row. */
export const HistoryButtons = ({ run }: { run: Run }) => (
  <span className="bar-group" role="group" aria-label={t("Historik")}>
    <ToolButton label={t("Ångra")} onClick={() => run(undo)}>
      <UndoIcon />
    </ToolButton>
    <ToolButton label={t("Gör om")} onClick={() => run(redo)}>
      <RedoIcon />
    </ToolButton>
  </span>
);

/** Where the cursor is. */
export const SceneBreakButton = ({ run }: { run: Run }) => (
  <ToolButton label={t("Scenbrytning")} onClick={() => run(insertSceneBreak)}>
    <SceneBreakIcon />
  </ToolButton>
);

export const CommentButton = ({ onComment }: Pick<FormatActions, "onComment">) => (
  <ToolButton label={t("Lägg till kommentar")} onClick={onComment}>
    <CommentIcon />
  </ToolButton>
);
