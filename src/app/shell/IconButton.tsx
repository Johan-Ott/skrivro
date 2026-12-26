import { shortcutOf, type CommandId } from "../shortcuts.js";
import type { MouseEvent, ReactNode } from "react";
import { SearchIcon } from "./icons.js";
import { t } from "../../i18n/i18n.js";

/** A button in the top bar, named for the tooltip; `shortcut` adds the keys the writer chose. */
export function IconButton(props: {
  label: string;
  shortcut?: CommandId;
  className?: string;
  onClick: (event: MouseEvent<HTMLElement>) => void;
  isDisabled?: boolean;
  children: ReactNode;
}) {
  const label = props.shortcut ? `${props.label} · ${shortcutOf(props.shortcut)}` : props.label;
  return (
    <button
      className={props.className ? `topbar-button ${props.className}` : "topbar-button"}
      aria-label={label}
      title={label}
      disabled={props.isDisabled}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
}

/** The palette finds text and runs every command. */
export const PaletteButton = ({ onSearch }: { onSearch: () => void }) => (
  <IconButton label={t("Sök och kommandon")} shortcut="palette" onClick={onSearch}>
    <SearchIcon />
  </IconButton>
);
