import { RemoteBadge } from "../settings/RemoteControlRow.js";
import { WindowControls } from "@llkit/shell/WindowControls.js";
import { HelpButton } from "./HelpButton.js";
import { NewsButton } from "./NewsButton.js";
import { UpdateButton } from "./UpdateButton.js";
import { DayProgress } from "./DayProgress.js";
import { TopbarMore } from "./TopbarMore.js";
import type { MouseEvent, ReactNode } from "react";
import type { MenuItem } from "@llkit/Menu.js";
import type { Today } from "../useWritingStats.js";
import type { Step, View } from "../useWritingMode.js";
import { IconButton, PaletteButton } from "./IconButton.js";
import { t } from "../../i18n/i18n.js";
import { toggleColumn } from "../blocks/layout.js";
import { ColumnIcon, FocusIcon, MenuIcon, SidebarIcon } from "./icons.js";

export interface TopbarProps {
  view: View;
  /** Shown instead of the day's words, as in Publicera. */
  title: string | null;
  today: Today;
  onMenu: (event: MouseEvent<HTMLElement>) => void;
  /** What the help button opens. */
  help: MenuItem[];
  onToggleSidebar: () => void;
  step: Step;
  onStep: (step: Step) => void;
  /** Comments and an editor's changes that wait in Redigera. */
  waiting: number;
  onProgress: () => void;
  onSearch: () => void;
  onFocus: () => void;
}

const STEPS: [Step, string, string][] = [
  ["skriv", t("Skriv"), t("Få ner texten, utan röda streck och kommentarer.")],
  ["redigera", t("Redigera"), t("Läs, föreslå och svara på kommentarer, med allt i marginalen.")],
  ["publicera", t("Publicera"), t("Gör boken: hur den ser ut, e-bok och tryck.")],
];

// The writing's three steps in order, so the way from text to book is seen.
function ModeSwitch({ step, onStep, waiting }: Pick<TopbarProps, "step" | "onStep" | "waiting">) {
  return (
    <div className="mode-switch" role="tablist" aria-label={t("Steg")}>
      {STEPS.map(([each, label, hint]) => (
        <button
          key={each}
          role="tab"
          aria-selected={each === step}
          className={each === step ? "mode chosen" : "mode"}
          title={hint}
          onClick={() => onStep(each)}
        >
          {label}
          {each === "redigera" && step !== "redigera" && waiting > 0 && (
            <span className="mode-badge">{waiting}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/** What is about Skrivro and not the book: a newer version, unread news and help. */
const SkrivroButtons = ({ help }: { help: MenuItem[] }) => (
  <>
    <UpdateButton />
    <NewsButton />
    <HelpButton items={help} />
  </>
);

type ShelfTopbarProps = Pick<TopbarProps, "title" | "onMenu" | "help"> & {
  /** The writer's picture. In a book the profile is in the menu. */
  profile: ReactNode;
};

export function ShelfTopbar(props: ShelfTopbarProps) {
  return (
    <header className="topbar" data-tauri-drag-region>
      <div className="topbar-start" data-tauri-drag-region>
        <IconButton label={t("Meny")} onClick={props.onMenu}>
          <MenuIcon />
        </IconButton>
        {props.profile}
      </div>
      <span className="topbar-title" data-tauri-drag-region>
        {props.title}
      </span>
      <div className="topbar-end" data-tauri-drag-region>
        <SkrivroButtons help={props.help} />
        <WindowControls />
      </div>
    </header>
  );
}

function TopbarStart(props: TopbarProps) {
  return (
    <div className="topbar-start" data-tauri-drag-region>
      <span data-look-button>
        <IconButton label={t("Meny")} onClick={props.onMenu}>
          <MenuIcon />
        </IconButton>
      </span>
      <IconButton
        label={t("Visa eller dölj sidomenyn")}
        className="sidebar-toggle"
        onClick={props.onToggleSidebar}
      >
        <SidebarIcon />
      </IconButton>
      <ModeSwitch step={props.step} onStep={props.onStep} waiting={props.waiting} />
    </div>
  );
}

/** The sidebar toggle's mirror, for the right column. */
const ColumnToggle = () => (
  <IconButton
    label={t("Visa eller dölj högerspalten")}
    className="column-toggle"
    onClick={toggleColumn}
  >
    <ColumnIcon />
  </IconButton>
);

function TopbarEnd(props: TopbarProps) {
  return (
    <div className="topbar-end" data-tauri-drag-region>
      <RemoteBadge />
      <SkrivroButtons help={props.help} />
      <PaletteButton onSearch={props.onSearch} />
      <IconButton
        label={t("Fokusläge")}
        shortcut="focus"
        className="focus-toggle"
        onClick={props.onFocus}
      >
        <FocusIcon />
      </IconButton>
      <TopbarMore {...props} />
      {props.view === "skriv" && <ColumnToggle />}
      <WindowControls />
    </div>
  );
}

export function Topbar(props: TopbarProps) {
  return (
    <header className="topbar" data-tauri-drag-region>
      <TopbarStart {...props} />
      {props.title === null ? (
        <span className="topbar-day" data-tauri-drag-region>
          <DayProgress today={props.today} onProgress={props.onProgress} />
        </span>
      ) : (
        <span className="topbar-title" data-tauri-drag-region>
          {props.title}
        </span>
      )}
      <TopbarEnd {...props} />
    </header>
  );
}
