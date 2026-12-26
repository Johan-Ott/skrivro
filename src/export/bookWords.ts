import { romanNumeral } from "../project/treeLabels.js";
import type { OutlineItem } from "./book.js";
import type { ChapterLabel } from "./bookDesign.js";

export type Opening = Extract<OutlineItem, { kind: "part" | "chapter" }>;

interface BookWords {
  part: string;
  chapter: string;
  contents: string;
  cover: string;
  copyright: string;
  rights: string;
  dedication: string;
  thanks: string;
  aboutAuthor: string;
  alsoBy: string;
  keepInTouch: string;
  stores: string;
  excerptFrom: (title: string) => string;
  about: (words: string) => string;
  byAuthor: (author: string) => string;
}

const WORDS: Record<string, BookWords> = {
  "sv-SE": {
    part: "Del",
    chapter: "Kapitel",
    contents: "Innehåll",
    cover: "Omslag",
    copyright: "Upphovsrätt",
    rights: "Alla rättigheter förbehållna.",
    dedication: "Dedikation",
    thanks: "Tack",
    aboutAuthor: "Om författaren",
    alsoBy: "Av samma författare",
    keepInTouch: "Håll kontakten",
    stores: "Var du hittar mina böcker",
    excerptFrom: (title) => `Ur ${title}`,
    about: (words) => `ca ${words} ord`,
    byAuthor: (author) => `av ${author}`,
  },
  "en-GB": {
    part: "Part",
    chapter: "Chapter",
    contents: "Contents",
    cover: "Cover",
    copyright: "Copyright",
    rights: "All rights reserved.",
    dedication: "Dedication",
    thanks: "Acknowledgements",
    aboutAuthor: "About the author",
    alsoBy: "Also by the author",
    keepInTouch: "Stay in touch",
    stores: "Where to find my books",
    excerptFrom: (title) => `From ${title}`,
    about: (words) => `approx. ${words} words`,
    byAuthor: (author) => `by ${author}`,
  },
  "nb-NO": {
    part: "Del",
    chapter: "Kapittel",
    contents: "Innhold",
    cover: "Omslag",
    copyright: "Opphavsrett",
    rights: "Alle rettigheter forbeholdt.",
    dedication: "Dedikasjon",
    thanks: "Takk",
    aboutAuthor: "Om forfatteren",
    alsoBy: "Av samme forfatter",
    keepInTouch: "Hold kontakten",
    stores: "Hvor du finner bøkene mine",
    excerptFrom: (title) => `Fra ${title}`,
    about: (words) => `ca. ${words} ord`,
    byAuthor: (author) => `av ${author}`,
  },
  "da-DK": {
    part: "Del",
    chapter: "Kapitel",
    contents: "Indhold",
    cover: "Omslag",
    copyright: "Ophavsret",
    rights: "Alle rettigheder forbeholdes.",
    dedication: "Dedikation",
    thanks: "Tak",
    aboutAuthor: "Om forfatteren",
    alsoBy: "Af samme forfatter",
    keepInTouch: "Hold kontakten",
    stores: "Hvor du finder mine bøger",
    excerptFrom: (title) => `Fra ${title}`,
    about: (words) => `ca. ${words} ord`,
    byAuthor: (author) => `af ${author}`,
  },
  "fi-FI": {
    part: "Osa",
    chapter: "Luku",
    contents: "Sisällys",
    cover: "Kansi",
    copyright: "Tekijänoikeudet",
    rights: "Kaikki oikeudet pidätetään.",
    dedication: "Omistus",
    thanks: "Kiitokset",
    aboutAuthor: "Kirjailijasta",
    alsoBy: "Samalta kirjailijalta",
    keepInTouch: "Pidetään yhteyttä",
    stores: "Mistä löydät kirjani",
    excerptFrom: (title) => `Otteita teoksesta ${title}`,
    about: (words) => `noin ${words} sanaa`,
    byAuthor: (author) => author,
  },
  "de-DE": {
    part: "Teil",
    chapter: "Kapitel",
    contents: "Inhalt",
    cover: "Umschlag",
    copyright: "Urheberrecht",
    rights: "Alle Rechte vorbehalten.",
    dedication: "Widmung",
    thanks: "Danksagung",
    aboutAuthor: "Zur Person",
    alsoBy: "Ebenfalls erschienen",
    keepInTouch: "In Kontakt bleiben",
    stores: "Wo du meine Bücher findest",
    excerptFrom: (title) => `Aus ${title}`,
    about: (words) => `ca. ${words} Wörter`,
    byAuthor: (author) => `von ${author}`,
  },
};

export const bookWords = (language: string): BookWords =>
  WORDS[language] ?? (WORDS["sv-SE"] as BookWords);

export function headingLabel(item: Opening, language: string) {
  const words = bookWords(language);
  return item.kind === "part"
    ? `${words.part} ${romanNumeral(item.number)}`
    : `${words.chapter} ${item.number}`;
}

/** What a designed book prints above a title; without numbering neither parts nor chapters say. */
export function designedLabel(item: Opening, language: string, style: ChapterLabel): string | null {
  if (style === "ingen") return null;
  if (item.kind === "part" || style === "ord") return headingLabel(item, language);
  if (style === "siffra") return String(item.number);
  return romanNumeral(item.number);
}

/** A title that only repeats its label, as a new book's "Kapitel 1", is printed once. */
export const titleBesideLabel = (title: string, label: string | null) =>
  title === label ? "" : title;

// In any language: a book made in one can be given another, and keeps its first titles.
const labelOnly = (kind: "part" | "chapter") => {
  const words = Object.values(WORDS).map((each) => each[kind]);
  return new RegExp(`^(${words.join("|")})\\s+(\\d+|[ivxl]+)$`, "i");
};
const LABEL_ONLY = { part: labelOnly("part"), chapter: labelOnly("chapter") };

/** The title the writer gave; "" for one that only numbers it, as "Kapitel 1" or "Del II". */
export const ownTitle = ({ kind, title }: Pick<Opening, "kind" | "title">) =>
  LABEL_ONLY[kind].test(title.trim()) ? "" : title;

/** A part's or chapter's heading as the book prints it; without numbering only its own title. */
export function printedHeading(item: Opening, language: string, style: ChapterLabel) {
  const label = designedLabel(item, language, style);
  const title = style === "ingen" ? ownTitle(item) : titleBesideLabel(item.title, label);
  return { label, title };
}

/** The contents' line for a part or chapter: the label and the title, or what there is.
 *  Without numbering a line with no title of its own keeps the number, so it can be found. */
export function contentsLabel(item: Opening, language: string, style: ChapterLabel = "ord") {
  if (style === "ingen") return ownTitle(item) || String(item.number);
  const label = headingLabel(item, language);
  const title = titleBesideLabel(item.title, label);
  return title ? `${label}. ${title}` : label;
}

/** Rounded to hundreds, as agents and publishers expect; a short text is never "about 0". */
export const roundedWords = (words: number, language: string) =>
  bookWords(language).about(
    Math.max(words > 0 ? 100 : 0, Math.round(words / 100) * 100).toLocaleString(language),
  );
