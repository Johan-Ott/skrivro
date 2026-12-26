import {
  AllSelection,
  TextSelection,
  type Command,
  type EditorState,
  type Selection,
} from "prosemirror-state";
import { useEditorState } from "../editor/editorStore.js";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { useEditorView } from "../editor/useEditorView.js";
import {
  CommentButton,
  HistoryButtons,
  MarkButtons,
  SceneBreakButton,
  type FormatActions,
} from "./FormatButtons.js";
import { ListButtons } from "./AlignButtons.js";
import { StylePicker } from "./StylePicker.js";
import type { BookStyles } from "./StylesDialog.js";
import { misspelledAtCaret } from "./spelling/Corrections.js";
import { RowOverflow, useFolding } from "./RowOverflow.js";
import { usePhone } from "./phone/usePhone.js";
import { countWordsBetween } from "../manuscript/wordCount.js";
import { t, formatNumber } from "../i18n/i18n.js";

type Editor = ReturnType<typeof useEditorView>;

const BAR_HEIGHT = 46;

// How long the chosen passage is; the whole text's words are in the sidebar.
function ShownWords({ editorState }: { editorState: EditorState | null }) {
  if (!editorState || editorState.selection.empty) return null;
  const { doc, selection } = editorState;
  const words = countWordsBetween(doc, selection.from, selection.to);
  return (
    <span className="selection-words">
      {words === 1 ? t("1 ord") : t("{count} ord", { count: formatNumber(words) })}
    </span>
  );
}

// Focus moving in or out of the text makes no transaction, so it is followed here.
function useIsBarWanted(editor: Editor) {
  const [hasFocus, setFocus] = useState(false);
  const element = editor.viewRef.current?.dom;
  useEffect(() => {
    if (!element) return;
    const onFocus = () => setFocus(true);
    // The style menu takes the focus while it is open; the bar it belongs to stays.
    const onBlur = (event: FocusEvent) =>
      setFocus(event.relatedTarget instanceof Element && !!event.relatedTarget.closest(".menu"));
    element.addEventListener("focus", onFocus);
    element.addEventListener("blur", onBlur);
    return () => {
      element.removeEventListener("focus", onFocus);
      element.removeEventListener("blur", onBlur);
    };
  }, [element]);
  return hasFocus;
}

// On a phone the bar waits just above the tools over the keyboard, out of the way of the fingers
// that drag the selection's ends.
const phoneBarTop = () =>
  (document.querySelector(".phone-toolbar")?.getBoundingClientRect().top ??
    window.visualViewport?.height ??
    window.innerHeight) -
  BAR_HEIGHT -
  8;

// The words chosen, whether dragged over or all of them with Ctrl+A.
const isChosenText = (selection: Selection | undefined): selection is Selection =>
  (selection instanceof TextSelection || selection instanceof AllSelection) && !selection.empty;

// A misspelled word clicked or double-clicked has its corrections under it; the phone's row
// stays away so the two never stack.
function isPhoneRowWanted(editor: Editor, hasFocus: boolean) {
  const state = editor.viewRef.current?.state ?? null;
  return hasFocus && isChosenText(state?.selection) && misspelledAtCaret(editor, state) === null;
}

interface BarProps extends FormatActions {
  editor: Editor;
  styles: BookStyles;
  /** The words out of the scene and into the note Strukna, to be got back later. */
  onMoveToCuts?: (() => void) | undefined;
  // Redigera has its walk where the format row stands; the row stays, hidden, to keep its folding.
  hidesFormatRow?: boolean;
}

// The phone's own menu over a selection is turned off (MainActivity.kt), so copying is here, after
// what only Skrivro does; the footnote is in the tools over the keyboard.
const PhoneRow = ({ onComment, onMoveToCuts, editorState, run }: RowProps) => (
  <>
    <MarkButtons editorState={editorState} run={run} />
    <button className="icon-button" onClick={onComment}>
      {t("Kommentera")}
    </button>
    {onMoveToCuts && (
      <button className="icon-button" onClick={onMoveToCuts}>
        {t("Flytta till Strukna")}
      </button>
    )}
    <button className="icon-button" onClick={() => document.execCommand("copy")}>
      {t("Kopiera")}
    </button>
    <button className="icon-button" onClick={() => document.execCommand("cut")}>
      {t("Klipp ut")}
    </button>
  </>
);

type RowProps = BarProps & { editorState: EditorState | null; run: (command: Command) => void };

// Fixed over the text: what a writer uses often, with the rest in ⋯ last. A narrow one folds the
// selection's words away first, then the lists, then the scene break and the comment.
const FixedRow = (props: RowProps & { folded: number }) => (
  <>
    <HistoryButtons run={props.run} />
    <StylePicker {...props} />
    <MarkButtons {...props} />
    {props.folded < 2 && <ListButtons {...props} />}
    {props.folded < 3 && (
      <span className="bar-group" role="group" aria-label={t("Infoga")}>
        <SceneBreakButton run={props.run} />
        <CommentButton onComment={props.onComment} />
      </span>
    )}
    {props.folded < 1 && <ShownWords editorState={props.editorState} />}
    <RowOverflow {...props} hasLists={props.folded >= 2} hasInserts={props.folded >= 3} />
  </>
);

const Bar = (props: {
  className: string;
  label: string;
  style: object;
  barRef?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) => (
  <div
    ref={props.barRef}
    className={props.className}
    role="toolbar"
    aria-label={props.label}
    style={props.style}
    onMouseDown={(event) => event.preventDefault()}
  >
    {props.children}
  </div>
);

function FixedBar(row: RowProps) {
  const fixed = useRef<HTMLDivElement>(null);
  const folded = useFolding(fixed, row.editorState?.selection.empty === false ? "words" : "");
  return (
    <Bar
      className="selection-bar fixed"
      label={t("Formatering")}
      style={row.hidesFormatRow ? { display: "none" } : {}}
      barRef={fixed}
    >
      <FixedRow {...row} folded={folded} />
    </Bar>
  );
}

/** The format row fixed over the text. A phone, with no row above, has one over a selection;
 * on a computer what can be done with chosen words is in their right-click menu. */
export function SelectionBar(props: BarProps) {
  const { editor } = props;
  const editorState = useEditorState(editor);
  const isWanted = useIsBarWanted(editor);
  const isPhone = usePhone();
  const row = { ...props, editorState, run: editor.run };
  return (
    <>
      {!isPhone && <FixedBar {...row} />}
      {isPhone && isPhoneRowWanted(editor, isWanted) && (
        <Bar className="selection-bar phone" label={t("Markering")} style={{ top: phoneBarTop() }}>
          <PhoneRow {...row} />
        </Bar>
      )}
    </>
  );
}
