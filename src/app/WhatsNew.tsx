import { useEffect, useState } from "react";
import { browserStorage } from "@llkit/storage/browserStorage.js";
import { Dialog } from "@llkit/controls.js";
import { createStore } from "@llkit/store.js";
import { changesIn, changesSince, keptNotes, type Release } from "@llkit/releaseNotes.js";
import { useFeedbackDialog } from "@llkit/feedback/FeedbackDialog.js";
import { platform } from "./platform.js";
import { t } from "../i18n/i18n.js";
import { newsPage } from "./settings/helpTab.js";

const RELEASES = "https://api.github.com/repos/Johan-Ott/skrivro/releases?per_page=30";

export const newsLabel = () => t("Nytt i Skrivro {version}", { version: __APP_VERSION__ });

// Between a version and itself there is nothing, so then the version's own notes are shown.
function changesBetween(releases: Release[], from: string, to: string) {
  if (from !== to) return changesSince(releases, from, to);
  return changesIn(releases.find((release) => release.tag_name === `v${to}`)?.body ?? "");
}

/** What is new after `from` up to `to`, from every release between them; the notes at hand
 * until they are read, and when there is no network. */
export function useChangesSince(from: string, to: string, notes: string) {
  const [changes, setChanges] = useState(() => changesIn(notes));
  useEffect(() => {
    void platform
      .webFetch(RELEASES)
      .then((response) => (response.ok ? response.json() : null))
      .then((found: Release[] | null) => {
        const since = found ? changesBetween(found, from, to) : [];
        if (since.length > 0) setChanges(since);
      })
      .catch(() => undefined);
  }, [from, to]);
  return changes;
}

/** The changes, or a plain line when the releases say none. */
export function Changes({ changes }: { changes: string[] }) {
  if (changes.length === 0) return <p>{t("Rättelser och förbättringar.")}</p>;
  return (
    <ul className="release-changes">
      {changes.map((change) => (
        <li key={change}>{change}</li>
      ))}
    </ul>
  );
}

const SEEN = "skrivro.seenVersion";

// The version whose news the writer last opened, as it was when Skrivro started. A fresh install
// has nothing to tell, so its own version counts as seen.
const seenAtStart = browserStorage().getItem(SEEN) ?? __APP_VERSION__;
browserStorage().setItem(SEEN, seenAtStart);

const isOpen = createStore(false);
const isUnread = createStore(seenAtStart !== __APP_VERSION__);

/** Whether an update brought news the writer has not opened yet. */
export const useHasNews = () => isUnread.use();

/** Nytt i Skrivro, from the top bar or the phone's menu. It never opens by itself. */
export function openNews() {
  browserStorage().setItem(SEEN, __APP_VERSION__);
  isUnread.set(false);
  isOpen.set(true);
}

function NewsDialog(props: { onClose: () => void; onFeedback: () => void }) {
  const changes = useChangesSince(seenAtStart, __APP_VERSION__, keptNotes(__APP_VERSION__));
  return (
    <Dialog label={newsLabel()} onClose={props.onClose}>
      <Changes changes={changes} />
      <button className="link-button" onClick={() => void platform.openLink(newsPage())}>
        {t("Se allt som är nytt och vad som kommer")}
      </button>
      <div className="dialog-actions">
        <button className="button ghost" onClick={props.onFeedback}>
          {t("Tyck till")}
        </button>
        <button className="button primary" onClick={props.onClose}>
          {t("Stäng")}
        </button>
      </div>
    </Dialog>
  );
}

/** What is new since the news was last opened, and a way to say what you think. */
export function NewsLayer() {
  const feedback = useFeedbackDialog();
  const close = () => isOpen.set(false);
  return (
    <>
      {isOpen.use() && <NewsDialog onClose={close} onFeedback={() => (close(), feedback.open())} />}
      {feedback.layer}
    </>
  );
}
