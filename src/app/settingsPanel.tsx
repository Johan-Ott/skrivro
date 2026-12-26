import { createStore } from "@llkit/store.js";

// Whether the text's look (Aa) is open: the menu opens it, the writing area shows it.
const isOpen = createStore(false);
export const setSettingsOpen = isOpen.set;
export const closeSettings = () => isOpen.set(false);

export function usePanels() {
  return { isSettingsOpen: isOpen.use(), setSettingsOpen };
}
