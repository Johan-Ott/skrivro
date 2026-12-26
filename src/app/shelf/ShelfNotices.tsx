import { ShelfProblemToast } from "./ShelfProblem.js";
import { Opening } from "./useBookActions.js";

/** Over the shelf: what is happening to a book, and what went wrong with one. */
export const ShelfNotices = ({ saying }: { saying: string | null }) => (
  <>
    <Opening saying={saying} />
    <ShelfProblemToast />
  </>
);
