import { useRef, type ReactNode } from "react";

/** The page behind a dialog. Text selected in the dialog and let go outside also counts as a click
 * here to the browser, so only a click whose press began here closes the dialog. */
export function Backdrop(props: { onClose: () => void; children: ReactNode }) {
  const isPressedHere = useRef(false);
  return (
    <div
      className="dialog-backdrop"
      onPointerDown={(event) => (isPressedHere.current = event.target === event.currentTarget)}
      onClick={(event) => {
        event.stopPropagation();
        if (isPressedHere.current) props.onClose();
      }}
    >
      {props.children}
    </div>
  );
}
