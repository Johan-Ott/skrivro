import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Backdrop } from "./Backdrop.js";
import { useMenuButton } from "./Menu.js";
import { useEscape } from "./keys.js";
import { t } from "./i18n.js";

// The app's own controls; use them instead of native ones so every choice looks the same.

export function Row(props: { label: string; hint?: string | undefined; children?: ReactNode }) {
  return (
    <div className="settings-row">
      <span className="setting-text">
        <span>{props.label}</span>
        {props.hint && <span className="setting-hint">{props.hint}</span>}
      </span>
      <span className="settings-control">{props.children}</span>
    </div>
  );
}

export function Switch(props: { label: string; isOn: boolean; onFlip: () => void }) {
  return (
    <button
      type="button"
      className="toggle"
      role="switch"
      aria-checked={props.isOn}
      aria-label={props.label}
      onClick={props.onFlip}
    >
      <span />
    </button>
  );
}

export function Choice<T extends string>(props: {
  label: string;
  value: T;
  options: [T, string][];
  onSelect: (value: T) => void;
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={props.label}>
      {props.options.map(([value, text]) => (
        <button
          type="button"
          key={value}
          role="radio"
          aria-checked={value === props.value}
          onClick={() => props.onSelect(value)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** A button showing the current choice; it opens the app's menu with that choice checked. */
export function Dropdown<T extends string>(props: {
  label: string;
  value: T;
  options: [T, string][];
  onSelect: (value: T) => void;
}) {
  const items = props.options.map(([value, text]) => ({
    label: text,
    isChecked: value === props.value,
    onSelect: () => props.onSelect(value),
  }));
  const menu = useMenuButton(props.label, items);
  const current = props.options.find(([value]) => value === props.value)?.[1] ?? "";
  return (
    <>
      <button
        type="button"
        className="dropdown"
        aria-label={props.label}
        aria-haspopup="menu"
        onClick={menu.open}
      >
        {current}
      </button>
      {menu.menu}
    </>
  );
}

/** The × at the top right of a panel or a dialog: whatever lies over the text closes this way,
 * while a view the writer went to has Tillbaka at its top left. */
export function CloseButton(props: {
  label?: string | undefined;
  onClose: () => void;
  isPhoneBack?: boolean | undefined;
}) {
  const label = props.label ?? t("Stäng");
  return (
    <button
      className="close-button"
      aria-label={label}
      title={label}
      data-phone-back={props.isPhoneBack || undefined}
      onClick={props.onClose}
    >
      ×
    </button>
  );
}

/** Tillbaka at the top left of a view the writer went to, the same everywhere: an arrow and where
 * it leads, with a key to press for it when there is one. */
export function BackButton(props: {
  label?: string;
  hint?: string;
  className?: string;
  isPhoneBack?: boolean;
  onBack: () => void;
}) {
  const label = props.label ?? t("Tillbaka");
  return (
    <button
      className={props.className ? `back-button ${props.className}` : "back-button"}
      aria-label={label}
      data-phone-back={props.isPhoneBack || undefined}
      onClick={props.onBack}
    >
      <span aria-hidden="true">←</span>
      <span className="back-button-words">{label}</span>
      {props.hint && <span className="back-button-key">{props.hint}</span>}
    </button>
  );
}

/** A modal dialog with a title; Escape or a click outside closes it. */
export function Dialog(props: {
  label: string;
  className?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEscape(props.onClose);
  // Drawn at the top of the page, so no panel it was opened from can cover it.
  return createPortal(
    <Backdrop onClose={props.onClose}>
      <div
        className={`dialog ${props.className ?? ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={props.label}
      >
        <span className="dialog-title">{props.label}</span>
        {props.children}
      </div>
    </Backdrop>,
    document.body,
  );
}

/** The same row in a form: the action submits it, and waits until the form is ready. */
export function DialogActions(props: { isReady: boolean; label?: string; onClose: () => void }) {
  return (
    <div className="dialog-actions">
      <button type="button" className="button ghost" onClick={props.onClose}>
        {t("Avbryt")}
      </button>
      <button type="submit" className="button primary" disabled={!props.isReady}>
        {props.label ?? t("Skapa")}
      </button>
    </div>
  );
}

/** The row at the bottom of a dialog: Avbryt, and the action that saves. */
export function DialogButtons(props: {
  label?: string;
  /** False keeps the action grey until there is something to do it with. */
  isReady?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="dialog-actions">
      <button className="button ghost" onClick={props.onCancel}>
        {t("Avbryt")}
      </button>
      <button
        className="button primary"
        disabled={props.isReady === false}
        onClick={props.onConfirm}
      >
        {props.label ?? t("Spara")}
      </button>
    </div>
  );
}

/** The way out of a dialog that saves as it goes, for a screen with no Escape key. */
export const DoneButton = ({ onClose }: { onClose: () => void }) => (
  <div className="dialog-actions">
    <button className="button primary" onClick={onClose}>
      {t("Klar")}
    </button>
  </div>
);
