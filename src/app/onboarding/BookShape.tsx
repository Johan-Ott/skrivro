import { useState } from "react";
import { composeTemplate, structures, type BookTemplate } from "../../project/templates.js";
import { ImportLink, PieceToggles, StructureList } from "../templates/TemplateChoices.js";
import { packsFor, type Pack } from "../../project/packs.js";
import { defaultLabels } from "../../project/labels.js";
import { hasGenre, withStructure, withSuggestion } from "./books.js";
import { GenreSwatches, PlainSwatches } from "./CoverSwatches.js";
import type { FieldProps } from "./BookQuestions.js";
import { Chevron } from "../tree/Chevron.js";
import { t } from "../../i18n/i18n.js";

// The book's shape in one step: the genre that gives it a structure, what is blended in, and
// whether the writer plans first or writes their way forward. What the book gets shows below.

const WAYS: [boolean, string, string][] = [
  [true, t("Jag planerar först"), t("Ett kapitel för varje steg i strukturen.")],
  [false, t("Jag skriver mig fram"), t("Ett första kapitel, och stegen som en anteckning.")],
];

function WritingWay({ details, onChange }: FieldProps) {
  return (
    <div className="nb-ways" role="radiogroup" aria-label={t("Hur skriver du?")}>
      {WAYS.map(([isPlanned, label, hint]) => (
        <button
          key={label}
          type="button"
          role="radio"
          className="nb-choice plain"
          aria-checked={(details.isPlanned !== false) === isPlanned}
          onClick={() => onChange({ ...details, isPlanned })}
        >
          <span className="name">{label}</span>
          <span className="hint">{hint}</span>
        </button>
      ))}
    </div>
  );
}

export const chapterCount = (book: BookTemplate) =>
  book.parts.reduce((count, part) => count + part.chapters.length, 0);

const addedLabels = (book: BookTemplate) => {
  const standard = defaultLabels().map((label) => label.name);
  return book.labels.map(([name = ""]) => name).filter((name) => !standard.includes(name));
};

// The genre packs the book takes its guides and templates from.
function FromPacks({ packs }: { packs: Pack[] }) {
  if (packs.length === 0) return null;
  const names = packs.map((pack) => pack.name).join(", ");
  return (
    <>
      <dt>{t("Ur paketen")}</dt>
      <dd>{t("Guider och mallar från {packs}", { packs: names })}</dd>
    </>
  );
}

// What the choices give the book, so that each one shows what it does.
function WhatItGets(props: {
  book: BookTemplate;
  isPlanned: boolean;
  packs: Pack[];
  onSwap: () => void;
}) {
  const { book } = props;
  const added = addedLabels(book);
  const count = props.isPlanned ? chapterCount(book) : Math.min(1, chapterCount(book));
  return (
    <dl className="book-gets" aria-label={t("Boken får")}>
      <dt>{t("Struktur")}</dt>
      <dd>
        {book.name} · {t("{count} kapitel", { count })}{" "}
        <button className="link-button" onClick={props.onSwap}>
          {t("Byt")}
        </button>
      </dd>
      {book.sorts.length > 0 && <dt>{t("Anteckningar")}</dt>}
      {book.sorts.length > 0 && <dd>{book.sorts.join(", ")}</dd>}
      {added.length > 0 && <dt>{t("Etiketter")}</dt>}
      {added.length > 0 && <dd>{added.join(", ")}</dd>}
      <FromPacks packs={props.packs} />
    </dl>
  );
}

/** The writer's own structures beside the built-in ones, read by the dialog. */
export type OwnStructures = { own: BookTemplate[]; reload: () => Promise<void> };

type ShapeProps = FieldProps & OwnStructures & { libraryDir: string };

function StructureSwap(props: ShapeProps & { onDone: () => void }) {
  return (
    <>
      <StructureList
        details={props.details}
        own={props.own}
        onChange={(next) => (props.onDone(), props.onChange(withStructure(next, next.structure)))}
      />
      <ImportLink libraryDir={props.libraryDir} onImported={() => void props.reload()} />
    </>
  );
}

function Pieces({ details, onChange }: FieldProps) {
  return (
    <div className="nb-field">
      <span className="nb-label">{t("Blanda i")}</span>
      <PieceToggles
        chosen={details.pieces}
        except={details.genre ?? ""}
        onChange={(pieces) => onChange(withSuggestion({ ...details, pieces }))}
      />
    </div>
  );
}

// What most writers leave as it is: a book is ready to be made without opening it.
function MoreChoices(props: FieldProps) {
  const { type, genre, pieces } = props.details;
  const [isOpen, setOpen] = useState(pieces.length > 0);
  const hasColour = hasGenre(type) && !genre;
  return (
    <>
      <button
        type="button"
        className="link-button nb-more"
        aria-expanded={isOpen}
        onClick={() => setOpen(!isOpen)}
      >
        {hasColour ? t("Fler val: färg och blanda genrer") : t("Fler val: blanda genrer")}
        <Chevron isOpen={isOpen} />
      </button>
      {isOpen && hasColour && <PlainSwatches {...props} />}
      {isOpen && <Pieces {...props} />}
    </>
  );
}

function Choices(props: FieldProps & { hasSteps: boolean }) {
  return (
    <>
      {hasGenre(props.details.type) ? <GenreSwatches {...props} /> : <PlainSwatches {...props} />}
      {props.hasSteps && (
        <div className="nb-field">
          <span className="nb-label">{t("Hur skriver du?")}</span>
          <WritingWay {...props} />
        </div>
      )}
      <MoreChoices {...props} />
    </>
  );
}

/** `isSwapping`: the list of structures is open in place of the summary, held by the dialog so its
 * Tillbaka closes the list first. */
export function BookShape(
  props: ShapeProps & { isSwapping: boolean; setSwapping: (isSwapping: boolean) => void },
) {
  const { details, isSwapping, setSwapping } = props;
  const all = [...structures(), ...props.own];
  const structure = all.find((each) => each.id === details.structure) ?? all[0];
  if (!structure) return null;
  if (isSwapping) return <StructureSwap {...props} onDone={() => setSwapping(false)} />;
  return (
    <>
      <Choices {...props} hasSteps={structure.parts.length > 0} />
      <WhatItGets
        book={composeTemplate(structure, [details.genre ?? "", ...details.pieces])}
        isPlanned={details.isPlanned !== false}
        packs={packsFor([details.structure, details.genre ?? "", ...details.pieces]).filter(
          (pack) => pack.notes.length > 0,
        )}
        onSwap={() => setSwapping(true)}
      />
    </>
  );
}
