import { useMenuButton, type MenuItem } from "@llkit/Menu.js";
import type { AppState } from "../App.js";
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
  /** The row is too narrow for the ways to and from the editor, so ⋯ holds them. */
  isFolded: boolean;
  onReadIn: () => void;
  onSend: () => void;
}

// Once read, the letter opens again from here.
function letterItem({ rounds, shown, open }: AppState["rounds"]): MenuItem[] {
  const latest = rounds.at(-1);
  if (shown || !latest) return [];
  const label = t("Brev från {name}", { name: firstName(latest) });
  return [{ label, onSelect: () => open(rounds.length - 1) }];
}

function MoreButton({ items }: { items: MenuItem[] }) {
  const more = useMenuButton(t("Mer"), items);
  return (
    <>
      <button className="icon-button" aria-label={t("Mer")} title={t("Mer")} onClick={more.open}>
        ⋯
      </button>
      {more.menu}
    </>
  );
}

/** The end of Redigera's row: Manus or Bok, and the way the book goes to the editor and back. */
export function WalkBarEnd({ app, isFolded, onReadIn, onSend }: WalkBarEndProps) {
  const links = [
    ...letterItem(app.rounds),
    { label: t("Läs in redaktörens fil…"), onSelect: onReadIn },
  ];
  const send = { label: t("Skicka till redaktör…"), onSelect: onSend };
  return (
    <span className="walk-bar-end">
      <ReadAs app={app} />
      {isFolded ? (
        <MoreButton items={[...links, send]} />
      ) : (
        <>
          {links.map(({ label, onSelect }) => (
            <button key={label} className="link-button" onClick={onSelect}>
              {label}
            </button>
          ))}
          <button className="button small secondary" onClick={send.onSelect}>
            {send.label}
          </button>
        </>
      )}
    </span>
  );
}
