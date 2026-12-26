export interface SheetProps {
  /** The page the scene ends on, at the foot of the sheet, once the pages are counted. */
  folio?: { page: number } | null | undefined;
}

/** Only on paper does the text lie on a sheet with a page number. */
export const SheetEdges = ({ folio, isShown }: SheetProps & { isShown: boolean }) =>
  isShown && folio ? <span className="sheet-folio">{folio.page}</span> : null;
