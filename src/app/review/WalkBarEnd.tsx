import { useMenuButton, type MenuItem } from "@llkit/Menu.js";
import type { AppState } from "../App.js";
import { ChevronDownIcon } from "../shell/icons.js";
import { firstName } from "./roundWords.js";
import { t } from "../../i18n/i18n.js";

// Manus reads as the writer writes; Bok as the page will look, in the book's type.
function ReadAs({ app }: { app: AppState }) {
  const { settings, onChangeSettings } = app.writingMode;
  const option = (label: string, bookType: boolean) => (
    <button
      role="radio"
      aria-checked={settings.bookType === bookType}
      onClick={() => onChangeSettings((current) => ({ ...current, bookType }))}
    >
      {label}
    </button>
  );
  return (
    <div className="segmented small" role="radiogroup" aria-label={t("Läs som")}>
      {option(t("Manus"), false)}
      {option(t("Bok"), true)}
    </div>
  );
}

interface WalkBarEndProps {
  app: AppState;
  onReadIn: () => void;
  onSend: () => void;
}

// Once read, the letter opens again from here.
function letterItem({ rounds, shown, open }: AppState["rounds"]): MenuItem[] {
  const latest = rounds.at(-1);
  if (shown || !latest) return [];
  const label = t("Brev från {name}", { name: firstName(latest) });
  return [{ label, separatorBefore: true, onSelect: () => open(rounds.length - 1) }];
}

// Out to the editor and back in, the two halves of one errand.
function EditorButton({ items }: { items: MenuItem[] }) {
  const menu = useMenuButton(t("Redaktör"), items);
  return (
    <>
      <button className="button small secondary" aria-haspopup="menu" onClick={menu.open}>
        {t("Redaktör")} <ChevronDownIcon />
      </button>
      {menu.menu}
    </>
  );
}

/** The end of Redigera's row: Manus or Bok, and the way the book goes to the editor and back. */
export function WalkBarEnd({ app, onReadIn, onSend }: WalkBarEndProps) {
  return (
    <span className="walk-bar-end">
      <ReadAs app={app} />
      <EditorButton
        items={[
          { label: t("Skicka till redaktör…"), onSelect: onSend },
          { label: t("Läs in redaktörens fil…"), onSelect: onReadIn },
          ...letterItem(app.rounds),
        ]}
      />
    </span>
  );
}
