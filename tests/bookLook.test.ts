import { describe, expect, it } from "vitest";
import { bookLook, chapterLabel, chapterTitle, placeInBook } from "../src/app/bookLook";

describe("book type follows the book's design", () => {
  it("numbers the chapter as the printed book does", () => {
    expect(chapterLabel({}, 8, "Brevet")).toBe("Kapitel 8");
    expect(chapterLabel({ design: { chapterLabel: "romersk" } }, 8, "Brevet")).toBe("VIII");
    expect(chapterLabel({ design: { chapterLabel: "ingen" } }, 8, "Brevet")).toBeNull();
  });

  it("names the place in the book without a number when the book has none", () => {
    const fields = { design: { chapterLabel: "ingen" } };

    expect(placeInBook({}, 8, "Köket")).toBe("Kapitel 8 · Köket");
    expect(placeInBook(fields, 8, "Köket")).toBe("Köket");
    expect(chapterTitle({}, "Kapitel 8")).toBe("Kapitel 8");
    expect(chapterTitle(fields, "Kapitel 8")).toBe("");
  });

  it("takes the drop cap, title case and scene break from the design", () => {
    expect(bookLook({})).toEqual({ classes: "drop-cap title-vanlig", breakSign: "* * *" });
    const look = bookLook({ design: { dropCap: false, leadIn: true, sceneBreak: "bild" } });
    expect(look).toEqual({ classes: "lead-in title-vanlig break-picture", breakSign: null });
  });
});
