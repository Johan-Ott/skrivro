import { describe, expect, it } from "vitest";
import { DEFAULT_DESIGN } from "../src/export/bookDesign";
import { contentsLabel, ownTitle, printedHeading } from "../src/export/bookWords";
import { openingHtml } from "../src/export/epubDesign";

const newBooksChapter = { kind: "chapter" as const, number: 1, title: "Kapitel 1" };

describe("a chapter whose title repeats its label", () => {
  it("is printed once in the chapter heading", () => {
    const look = { design: { ...DEFAULT_DESIGN, chapterLabel: "ord" as const }, images: new Map() };

    const heading = openingHtml(newBooksChapter, "sv-SE", look);

    expect(heading).toContain('<span class="label">Kapitel 1</span>');
    expect(heading).not.toContain('<span class="title">');
  });

  it("is left out when the design has no numbering", () => {
    const look = {
      design: { ...DEFAULT_DESIGN, chapterLabel: "ingen" as const },
      images: new Map(),
    };

    const heading = openingHtml(newBooksChapter, "sv-SE", look);

    expect(heading).not.toContain("Kapitel 1");
    expect(heading).not.toContain("<h1>");
  });

  it("is printed once in the contents", () => {
    expect(contentsLabel(newBooksChapter, "sv-SE")).toBe("Kapitel 1");
  });

  it("keeps a real title after the label", () => {
    expect(contentsLabel({ ...newBooksChapter, title: "Brevet" }, "sv-SE")).toBe(
      "Kapitel 1. Brevet",
    );
  });
});

describe("a book without numbering", () => {
  const part = { kind: "part" as const, number: 2, title: "Våren" };

  it("prints a part's own title without saying which part it is", () => {
    expect(printedHeading(part, "sv-SE", "ingen")).toEqual({ label: null, title: "Våren" });
  });

  it("lists only the titles in the contents, and the number where there is none", () => {
    expect(contentsLabel(part, "sv-SE", "ingen")).toBe("Våren");
    expect(contentsLabel(newBooksChapter, "sv-SE", "ingen")).toBe("1");
  });

  it("knows a title that only numbers, in any of the book languages", () => {
    const titles = [
      "Kapitel 12",
      "Chapter 1",
      "Luku IV",
      "Kapitel 1: Fyren",
      "Chapter One",
      "1984",
    ];

    const own = titles.map((title) => ownTitle({ kind: "chapter", title }));

    expect(own).toEqual(["", "", "", "Kapitel 1: Fyren", "Chapter One", "1984"]);
  });
});
