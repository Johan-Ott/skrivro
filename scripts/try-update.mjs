// Windows: a real old Skrivro, under an identifier of its own, updates itself from this computer
// in the three ways an update is installed. Run by .github/workflows/update.yml.
import { execFileSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { chromium } from "@playwright/test";

const OLD = "90.0.0";
const NEW = "90.0.1";
const NAME = "Skrivro Uppdateringsprov";
const SERVER_PORT = 8765;
const WEBVIEW_PORT = 9335;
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
  const identifier = "se.skrivro.uppdateringsprov";
  writeFileSync(
    config,
    JSON.stringify({ version, productName: NAME, identifier, bundle, plugins: { updater } }),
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

function serve({ installer, signature }) {
  const url = `http://127.0.0.1:${SERVER_PORT}/setup.exe`;
  const platforms = { "windows-x86_64": { signature, url } };
  const latest = JSON.stringify({ version: NEW, notes: "- Prov", platforms });
  return createServer((request, response) =>
    response.end(request.url === "/setup.exe" ? readFileSync(installer) : latest),
  ).listen(SERVER_PORT, "127.0.0.1");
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
  start();
}

function start() {
  const port = `--remote-debugging-port=${WEBVIEW_PORT}`;
  const env = { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: port };
  spawn(exe(), [], { env, detached: true, stdio: "ignore" }).unref();
}

async function connect() {
  let browser;
  const isOpen = async () => {
    browser = await chromium.connectOverCDP(`http://127.0.0.1:${WEBVIEW_PORT}`).catch(() => null);
    return Boolean(browser?.contexts()[0]?.pages()[0]);
  };
  await until("fönstret är öppet", isOpen);
  return { browser, page: browser.contexts()[0].pages()[0] };
}

const isFetched = (page) => () =>
  page.evaluate(
    (version) => globalThis.localStorage.getItem("skrivro.waitingUpdate") === version,
    NEW,
  );

async function closesIntoNew(installer) {
  say("När fönstret stängs:");
  await startOld(installer);
  const { browser, page } = await connect();
  await until("den nya är hämtad", isFetched(page));
  await browser.close();
  close(false);
  await until(`${NEW} är installerad`, () => installed().startsWith(NEW));
  await wait(10_000);
  if (running()) throw new Error("Skrivro startade igen fast det stängdes");
  say("  ok: Skrivro är fortfarande stängt");
}

async function restartsIntoNew(installer) {
  say("Med knappen Uppdatera:");
  await startOld(installer);
  const { page } = await connect();
  await page.evaluate(() =>
    globalThis.localStorage.setItem("skrivro.app", JSON.stringify({ isOnboardingDone: true })),
  );
  await page.reload();
  await page.locator(".update-button").click();
  await page.locator(".dialog-actions .primary").click();
  await until(`${NEW} är installerad`, () => installed().startsWith(NEW));
  await until("Skrivro har startat igen", () => running() > 0);
}

async function startsIntoNew(installer) {
  say("Vid nästa start, när datorn stängdes av med Skrivro öppet:");
  await startOld(installer);
  const { browser, page } = await connect();
  await until("den nya är hämtad", isFetched(page));
  await wait(10_000);
  await browser.close();
  close(true);
  await until("Skrivro är stängt", () => running() === 0);
  if (!installed().startsWith(OLD)) throw new Error("Uppdaterades redan när den stängdes av");
  start();
  await until(`${NEW} är installerad`, () => installed().startsWith(NEW));
  await until("Skrivro har startat igen", () => running() > 0);
}

const key = makeKey();
const newBuild = build(NEW, key);
const oldBuild = build(OLD, key);
const server = serve(newBuild);
await closesIntoNew(oldBuild.installer);
await restartsIntoNew(oldBuild.installer);
await startsIntoNew(oldBuild.installer);
close(true);
server.close();
say("Alla tre sätten uppdaterade Skrivro.");
process.exit(0);
