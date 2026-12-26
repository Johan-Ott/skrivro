// Windows: a real old Skrivro, under an identifier of its own, updates itself from this computer
// in the three ways an update is installed. Run by .github/workflows/update.yml.
import { execFileSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { chromium } from "@playwright/test";

const OLD = "90.0.0";
const NEW = "90.0.1";
const NAME = "Skrivro Uppdateringsprov";
const SERVER_PORT = 8765;
// The port Skrivro opens itself, when asked by a file in its own folder (src-tauri/src/remote.rs).
const WEBVIEW_PORT = 9334;
const TEST_ID = "se.skrivro.uppdateringsprov";
const BUNDLES = "src-tauri/target/release/bundle/nsis";

const work = mkdtempSync(join(tmpdir(), "skrivro-update-"));
const installDir = join(process.env.LOCALAPPDATA, NAME);
const say = (text) => process.stdout.write(`${text}\n`);
const npx = (args, env = {}) =>
  execFileSync("npx", args, { stdio: "inherit", shell: true, env: { ...process.env, ...env } });
const powershell = (command) =>
  execFileSync("powershell", ["-NoProfile", "-Command", command], { encoding: "utf8" }).trim();

async function until(what, isTrue, seconds = 90) {
  for (let second = 0; second < seconds; second++) {
    if (await isTrue()) return say(`  ok: ${what}`);
    await wait(1000);
  }
  throw new Error(`Hände inte inom ${seconds} s: ${what}`);
}

function makeKey() {
  const path = join(work, "key");
  npx(["tauri", "signer", "generate", "--ci", "-w", path]);
  return { path, publicKey: readFileSync(`${path}.pub`, "utf8").trim() };
}

function build(version, key) {
  const config = join(work, `${version}.json`);
  const updater = {
    pubkey: key.publicKey,
    endpoints: [`http://127.0.0.1:${SERVER_PORT}/latest.json`],
    dangerousInsecureTransportProtocol: true,
  };
  const bundle = { active: true, targets: ["nsis"], createUpdaterArtifacts: true };
  writeFileSync(
    config,
    JSON.stringify({
      version,
      productName: NAME,
      identifier: TEST_ID,
      bundle,
      plugins: { updater },
    }),
  );
  npx(["tauri", "build", "--config", config], {
    TAURI_SIGNING_PRIVATE_KEY: readFileSync(key.path, "utf8"),
    TAURI_SIGNING_PRIVATE_KEY_PASSWORD: "",
  });
  const installer = join(work, `${version}.exe`);
  const built = join(BUNDLES, `${NAME}_${version}_x64-setup.exe`);
  cpSync(built, installer);
  return { installer, signature: readFileSync(`${built}.sig`, "utf8") };
}

let downloads = 0;

function serve({ installer, signature }) {
  const url = `http://127.0.0.1:${SERVER_PORT}/setup.exe`;
  const platforms = { "windows-x86_64": { signature, url } };
  const latest = JSON.stringify({ version: NEW, notes: "- Prov", platforms });
  return createServer((request, response) => {
    const isInstaller = request.url === "/setup.exe";
    if (isInstaller) response.on("finish", () => downloads++);
    response.end(isInstaller ? readFileSync(installer) : latest);
  }).listen(SERVER_PORT, "127.0.0.1");
}

const exe = () => join(installDir, "skrivro.exe");
const installed = () =>
  existsSync(exe()) ? powershell(`(Get-Item '${exe()}').VersionInfo.ProductVersion`) : "";
const running = () =>
  Number(powershell(`@(Get-Process | Where-Object { $_.Path -eq '${exe()}' }).Count`));
// Without `isForced` the window is asked to close, as its own button does.
const close = (isForced) =>
  execFileSync("taskkill", ["/IM", "skrivro.exe", ...(isForced ? ["/F"] : [])]);

async function startOld(installer) {
  if (running()) close(true);
  await until("Skrivro är stängt", () => running() === 0);
  execFileSync(installer, ["/S"]);
  await until(`${OLD} är installerad`, () => installed().startsWith(OLD));
  downloads = 0;
  start();
}

const start = () => spawn(exe(), [], { detached: true, stdio: "ignore" }).unref();

// The app checks the signature and remembers the update a moment after the last byte.
async function untilFetched() {
  await until("den nya är hämtad", () => downloads > 0);
  await wait(10_000);
}

async function connect() {
  let page;
  const isOpen = async () => {
    const address = `http://127.0.0.1:${WEBVIEW_PORT}`;
    const browser = await chromium.connectOverCDP(address).catch(() => null);
    page = browser?.contexts()[0]?.pages()[0];
    return Boolean(page);
  };
  await until("fönstret går att styra", isOpen);
  return page;
}

async function closesIntoNew(installer) {
  await startOld(installer);
  await untilFetched();
  close(false);
  await until(`${NEW} är installerad`, () => installed().startsWith(NEW));
  await wait(10_000);
  if (running()) throw new Error("Skrivro startade igen fast det stängdes");
}

async function startsIntoNew(installer) {
  await startOld(installer);
  await untilFetched();
  close(true);
  await until("Skrivro är stängt", () => running() === 0);
  if (!installed().startsWith(OLD)) throw new Error("Uppdaterades redan när den stängdes av");
  start();
  await until(`${NEW} är installerad`, () => installed().startsWith(NEW));
  await until("Skrivro har startat igen", () => running() > 0);
}

async function restartsIntoNew(installer) {
  const folder = join(process.env.APPDATA, TEST_ID);
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "remote-control"), "");
  await startOld(installer);
  const page = await connect();
  await page.evaluate(() =>
    globalThis.localStorage.setItem("skrivro.app", JSON.stringify({ isOnboardingDone: true })),
  );
  await page.reload();
  await page.locator(".update-button").click();
  await page.locator(".dialog-actions .primary").click();
  await until(`${NEW} är installerad`, () => installed().startsWith(NEW));
  await until("Skrivro har startat igen", () => running() > 0);
}

// What runs on the computer when a way fails, which the log has no other trace of.
const processes = () =>
  powershell(
    "Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'skrivro|webview|setup' } | " +
      "ForEach-Object { $_.Name + ' ' + $_.CommandLine }",
  );

const WAYS = [
  ["När fönstret stängs", closesIntoNew],
  ["Vid nästa start, när datorn stängdes av med Skrivro öppet", startsIntoNew],
  ["Med knappen Uppdatera", restartsIntoNew],
];

async function tryAll(installer) {
  const failed = [];
  for (const [name, updates] of WAYS) {
    say(`${name}:`);
    await updates(installer).catch((error) => {
      failed.push(name);
      say(`  FEL: ${error.message}\n  Installerad: ${installed()}\n${processes()}`);
    });
  }
  return failed;
}

const key = makeKey();
const newBuild = build(NEW, key);
const oldBuild = build(OLD, key);
serve(newBuild);
const failed = await tryAll(oldBuild.installer);
if (running()) close(true);
say(failed.length > 0 ? `Misslyckades: ${failed.join(", ")}` : "Alla tre sätten fungerar.");
process.exit(failed.length > 0 ? 1 : 0);
