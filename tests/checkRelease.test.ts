import { describe, expect, it } from "vitest";
import { releaseProblems } from "../scripts/check-release.mjs";

const FILES = [
  "latest.json",
  "Skrivro-setup.exe",
  "Skrivro.apk",
  "Skrivro_1.0.3_x64-setup.exe",
  "Skrivro_1.0.3_x64-setup.exe.sig",
];

const updateOf = (version: string, signature = "signed") => ({
  version,
  platforms: {
    "windows-x86_64": {
      signature,
      url: `https://github.com/Johan-Ott/skrivro/releases/download/v${version}/Skrivro_${version}_x64-setup.exe`,
    },
  },
});

describe("releaseProblems", () => {
  it("finds nothing wrong with a whole release", () => {
    const problems = releaseProblems("1.0.3", FILES, updateOf("1.0.3"));

    expect(problems).toEqual([]);
  });

  it("names a file that is missing", () => {
    const files = FILES.filter((name) => name !== "Skrivro.apk");

    const problems = releaseProblems("1.0.3", files, updateOf("1.0.3"));

    expect(problems).toEqual(["Skrivro.apk is missing from the release."]);
  });

  it("stops an update file that names another version", () => {
    const problems = releaseProblems("1.0.3", FILES, updateOf("1.0.2"));

    expect(problems).toContain("latest.json is for 1.0.2, not 1.0.3.");
  });

  it("stops an update that is fetched from another release", () => {
    const update = { ...updateOf("1.0.2"), version: "1.0.3" };

    const problems = releaseProblems("1.0.3", FILES, update);

    expect(problems).toEqual(["latest.json does not point to this release's installer."]);
  });

  it("stops an update without a signature", () => {
    const problems = releaseProblems("1.0.3", FILES, updateOf("1.0.3", ""));

    expect(problems).toEqual(["latest.json has no signature, so no computer would install it."]);
  });
});
