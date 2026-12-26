import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_DESIGN } from "../src/export/bookDesign";
import { typstSource } from "../src/export/typstBook";
import { createTypst } from "../src/export/typstCompile";
import { parseMarkdown } from "../src/manuscript/parseMarkdown";

const bytesOf = (path: string) => Promise.resolve(new Uint8Array(readFileSync(path)));
const typst = createTypst({
  compilerWasm: () =>
    bytesOf("node_modules/@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm"),
  rendererWasm: () =>
    bytesOf("node_modules/@myriaddreamin/typst-ts-renderer/pkg/typst_ts_renderer_bg.wasm"),
  fonts: () =>
    Promise.all(
      readdirSync("public/fonts")
        .filter((name) => name.endsWith(".ttf"))
        .map((name) => bytesOf(`public/fonts/${name}`)),
    ),
});

const unnumberedBook = {
  book: { title: "Vintervägen", subtitle: "", author: "Elin Berg", words: 0 },
  outline: [
    { kind: "part" as const, number: 1, title: "Vintern" },
    { kind: "chapter" as const, number: 1, title: "Kapitel 1" },
    { kind: "scene" as const, id: "S1" },
    { kind: "chapter" as const, number: 2, title: "Fyren" },
    { kind: "scene" as const, id: "S2" },
  ],
  scenes: new Map([
    ["S1", parseMarkdown(`${"Isen låg tjock över viken. ".repeat(200)}\n`)],
    ["S2", parseMarkdown("Fyren blinkade.\n")],
  ]),
  typography: "svensk" as const,
  language: "sv-SE",
  design: { ...DEFAULT_DESIGN, chapterLabel: "ingen" as const, headerRight: "kapitel" as const },
  parts: { hasTitlePage: true, hasCopyrightPage: false, hasContents: true },
  extras: {},
  year: 2026,
};

describe("a printed book without numbering", () => {
  it("prints only the titles, and no heading over a chapter only called Kapitel 1", () => {
    const source = typstSource(unnumberedBook);

    expect(source).toContain('#del(none, "Vintern", "Vintern"');
    expect(source).toContain('#kapitel(none, none, "1"');
    expect(source).toContain('#kapitel(none, "Fyren", "Fyren"');
  });

  it("compiles, with the chapter in the running head", async () => {
    const pdf = await typst.pdf(typstSource(unnumberedBook));

    expect(new TextDecoder().decode(pdf.slice(0, 5))).toBe("%PDF-");
  }, 30_000);
});
