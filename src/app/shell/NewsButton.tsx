import { newsLabel, openNews, useHasNews } from "../WhatsNew.js";
import { IconButton } from "./IconButton.js";
import { NewsIcon } from "./icons.js";

/** Opens Nytt i Skrivro, and shows only while an update brought something the writer has not read.
 * Afterwards the news is under Hjälp. */
export function NewsButton() {
  if (!useHasNews()) return null;
  return (
    <IconButton label={newsLabel()} onClick={openNews}>
      <NewsIcon />
      <span className="news-dot" />
    </IconButton>
  );
}
