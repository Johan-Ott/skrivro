import type { KeyValueStorage } from "@llkit/storage/keyValueStore.js";
import { loadPreferences, savePreferences } from "../app/appPreferences.js";

const NORDIC = /^(sv|nb|nn|no|da)\b/i;

/** The very first start speaks the device's language: Swedish where it is read, else English. A
 * writer who already uses Skrivro keeps the language they have. */
export function chooseFirstLanguage(storage: KeyValueStorage, deviceLanguage: string) {
  if (storage.getItem("skrivro.app") !== null) return;
  const uiLanguage = NORDIC.test(deviceLanguage) ? "sv" : "en";
  savePreferences(storage, { ...loadPreferences(storage), uiLanguage });
}
