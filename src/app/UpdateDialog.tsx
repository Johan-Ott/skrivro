import { useState } from "react";
import { hideUpdate, installNow } from "@llkit/updates.js";
import { Dialog } from "@llkit/controls.js";
import { t } from "../i18n/i18n.js";
import type { AppUpdate } from "./platform.js";
import { flushAllSaves } from "./saveGuard.js";
import { Changes, useChangesSince } from "./WhatsNew.js";

// Saved first: a text that cannot be saved stays open, since the restart would lose it.
function useInstall(update: AppUpdate) {
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const install = async () => {
    setProblem(null);
    setProgress(0);
    if (!(await flushAllSaves())) {
      setProblem(t("Texten kunde inte sparas, så Skrivro startar inte om. Försök igen."));
    } else if (!(await installNow(update, setProgress))) {
      setProblem(t("Uppdateringen kunde inte installeras. Kontrollera nätet och försök igen."));
    }
    setProgress(null);
  };
  return { progress, problem, install };
}

function Actions(props: { update: AppUpdate; isBusy: boolean; onInstall: () => void }) {
  const { isDownload } = props.update;
  const action = isDownload ? t("Hämta") : t("Starta om och uppdatera");
  return (
    <div className="dialog-actions">
      <button className="button ghost" onClick={hideUpdate}>
        {isDownload ? t("Senare") : t("Fortsätt skriva")}
      </button>
      <button className="button primary" disabled={props.isBusy} onClick={props.onInstall}>
        {props.isBusy ? t("Uppdaterar…") : action}
      </button>
    </div>
  );
}

/** What the update brings, and the way to have it now. */
export function UpdateDialog({ update, isReady }: { update: AppUpdate; isReady: boolean }) {
  const { progress, problem, install } = useInstall(update);
  const changes = useChangesSince(__APP_VERSION__, update.version, update.notes ?? "");
  return (
    <Dialog label={t("Skrivro {version} finns", { version: update.version })} onClose={hideUpdate}>
      <Changes changes={changes} />
      {isReady && <p>{t("Den installeras av sig själv när du stänger Skrivro.")}</p>}
      {problem && <p role="alert">{problem}</p>}
      {progress !== null && !update.isDownload && (
        <progress className="update-progress" value={progress} max={1} aria-label={t("Hämtar")} />
      )}
      <Actions update={update} isBusy={progress !== null} onInstall={() => void install()} />
    </Dialog>
  );
}
