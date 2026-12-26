// `node scripts/check-release.mjs 1.0.3 assets.json latest.json`: stops a release that lacks a
// file or whose update file would send computers wrong. assets.json is from `gh release view`.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const installerOf = (version) => `Skrivro_${version}_x64-setup.exe`;

function missingFiles(version, files) {
  const installer = installerOf(version);
  const needed = ["latest.json", "Skrivro-setup.exe", "Skrivro.apk", installer, `${installer}.sig`];
  return needed
    .filter((name) => !files.includes(name))
    .map((name) => `${name} is missing from the release.`);
}

function updateProblems(version, update) {
  const windows = update.platforms?.["windows-x86_64"];
  const problems = [];
  if (update.version !== version) {
    problems.push(`latest.json is for ${update.version}, not ${version}.`);
  }
  if (!windows?.url?.endsWith(`/download/v${version}/${installerOf(version)}`)) {
    problems.push("latest.json does not point to this release's installer.");
  }
  if (!windows?.signature) {
    problems.push("latest.json has no signature, so no computer would install it.");
  }
  return problems;
}

/** What is wrong with a release, one line each; empty when it can be published. */
export function releaseProblems(version, files, update) {
  return [...missingFiles(version, files), ...updateProblems(version, update)];
}

function main([version, assetsFile, updateFile]) {
  const read = (path) => JSON.parse(readFileSync(path, "utf8"));
  const files = read(assetsFile).assets.map((asset) => asset.name);
  const problems = releaseProblems(version, files, read(updateFile));
  for (const problem of problems) process.stderr.write(`::error::${problem}\n`);
  if (problems.length > 0) process.exit(1);
  process.stdout.write(`Skrivro ${version} is whole: ${files.length} files.\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main(process.argv.slice(2));
