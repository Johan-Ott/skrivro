import { newsLabel, openNews, useHasNews } from "../WhatsNew.js";
import { IconButton } from "./IconButton.js";
import { NewsIcon } from "./icons.js";

/** Opens Nytt i Skrivro; a dot says an update brought something the writer has not read. */
export function NewsButton({ className }: { className?: string }) {
  const hasNews = useHasNews();
  return (
    <IconButton label={newsLabel()} {...(className && { className })} onClick={openNews}>
      <NewsIcon />
      {hasNews && <span className="news-dot" />}
    </IconButton>
  );
}
