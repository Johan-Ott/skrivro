import { useMenuButton, type MenuItem } from "@llkit/Menu.js";
import { t } from "../../i18n/i18n.js";
import { IconButton } from "./IconButton.js";
import { HelpIcon } from "./icons.js";

/** Help, feedback and Discord from the top bar: the same rows as Hjälp in the menu. */
export function HelpButton({ items, className }: { items: MenuItem[]; className?: string }) {
  const menu = useMenuButton(t("Hjälp och feedback"), items);
  return (
    <>
      <IconButton
        label={t("Hjälp och feedback")}
        {...(className && { className })}
        onClick={menu.open}
      >
        <HelpIcon />
      </IconButton>
      {menu.menu}
    </>
  );
}
