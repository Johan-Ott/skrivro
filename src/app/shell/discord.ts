import type { MenuItem } from "@llkit/Menu.js";
import { platform } from "../platform.js";
import { t } from "../../i18n/i18n.js";

// Must never expire: installed versions keep the invite they were built with.
const DISCORD_INVITE = "https://discord.gg/rkcQRvrXaY";

/** The way to Skrivro's Discord, for questions, ideas and other writers. */
export const discordItem = (): MenuItem => ({
  label: t("Skrivro på Discord"),
  onSelect: () => void platform.openLink(DISCORD_INVITE),
});
