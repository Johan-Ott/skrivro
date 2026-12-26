import { CrashOffer } from "@llkit/feedback/FeedbackDialog.js";
import { useEffect } from "react";
import {
  checkForUpdates,
  forgetAnswer,
  installNow,
  putOffUpdate,
  showUpdate,
  useUpdates,
} from "@llkit/updates.js";
import { keepNotes } from "@llkit/releaseNotes.js";
import { isLeftFromLastRun, listenForTouch } from "@llkit/waitingUpdate.js";
import { t } from "../i18n/i18n.js";
import type { AppUpdate } from "./platform.js";
import { flushAllSaves, saveGuard } from "./saveGuard.js";
import { UpdateDialog } from "./UpdateDialog.js";
import { NewsLayer } from "./WhatsNew.js";

// At the start and then every six hours, as long as Skrivro is open. A computer that starts
// without its network yet tries again soon.
const EVERY = 6 * 60 * 60 * 1000;
const RETRY = 10 * 60 * 1000;
const SAID_FOR = 4000;

function useRegularChecks() {
  useEffect(() => {
    let isStopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const look = async () => {
      const isDone = await checkForUpdates();
      if (!isStopped) timer = setTimeout(() => void look(), isDone ? EVERY : RETRY);
    };
    void look();
    return () => {
      isStopped = true;
      clearTimeout(timer);
    };
  }, []);
}

// On the shelf nothing waits to be saved and the window would close unguarded, so a fetched
// update keeps the guard on.
function useInstallOnClose(isReady: boolean) {
  useEffect(() => (isReady ? saveGuard(() => Promise.resolve(true)) : undefined), [isReady]);
}

// Read as Skrivro starts, before this run finds its own update.
const isLeft = isLeftFromLastRun(window.sessionStorage);
const isTouched = listenForTouch(window);

// The last run never got to install its update, as when the computer was shut down. It is
// installed now, unless the writer has already begun.
function useInstallAtStart(update: AppUpdate | null, isReady: boolean) {
  useEffect(() => {
    if (!update || !isReady || !isLeft || isTouched()) return;
    void flushAllSaves().then((isSaved) => (isSaved ? installNow(update) : false));
  }, [update, isReady]);
}

// A phone has no top bar for the Uppdatera button, and its update waits for the writer.
const PhoneNotice = ({ update }: { update: AppUpdate }) => (
  <div className="toast update-notice" role="status">
    <span>{t("Skrivro {version} finns.", { version: update.version })}</span>
    <button className="button primary small" onClick={showUpdate}>
      {t("Se vad som är nytt")}
    </button>
    <button className="button ghost small" onClick={putOffUpdate}>
      {t("Senare")}
    </button>
  </div>
);

function Answer({ answer }: { answer: "latest" | "failed" }) {
  useEffect(() => {
    const timer = setTimeout(forgetAnswer, SAID_FOR);
    return () => clearTimeout(timer);
  }, [answer]);
  return (
    <div className="toast update-notice" role="status">
      <span>
        {answer === "latest"
          ? t("Du har den senaste versionen av Skrivro.")
          : t("Det gick inte att söka efter uppdateringar. Kontrollera nätet och försök igen.")}
      </span>
    </div>
  );
}

/** A newer Skrivro is fetched and installed quietly on a computer, and offered on a phone. */
function VersionNotice() {
  useRegularChecks();
  const { update, isReady, isShown, isPutOff, answer } = useUpdates();
  useInstallOnClose(isReady);
  useInstallAtStart(update, isReady);
  useEffect(() => {
    if (update) keepNotes(update.version, update.notes ?? "");
  }, [update]);
  if (update && isShown) return <UpdateDialog update={update} isReady={isReady} />;
  if (update?.isDownload && !isPutOff) return <PhoneNotice update={update} />;
  return answer && <Answer answer={answer} />;
}

/** What Skrivro says at start: an offer to report a crash, and on a phone a new version. What is
 *  new waits behind its icon in the top bar. */
export const UpdateNotice = () => (
  <>
    <VersionNotice />
    <NewsLayer />
    <CrashOffer />
  </>
);
