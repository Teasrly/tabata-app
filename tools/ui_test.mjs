// Felületi teszt fej nélküli Chrome-mal (Chrome DevTools Protocol, függőség nélkül, Node 22+).
//
// Használat (előtte: python3 -m http.server 8766 --bind 127.0.0.1 a repó gyökerében):
//   node tools/ui_test.mjs shots <url> <kimeneti mappa> [szélesség x magasság]
//     képernyőképek minden állapotról
//   node tools/ui_test.mjs flow <url> <kimeneti mappa> <gyorsítás> <másodperc> [60|75|90]
//     gyorsított futás, az állapotváltások naplója: flow.txt
// A kimenet végén "HIBÁK:" sor: JS-hibák, konzolhibák, és ha bármi beszédszintézist hívna.

import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";

const [mode, url, out, a4, a5, a6] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const [vw, vh] = (mode === "shots" ? a4 || "390x844" : "390x844").split("x").map(Number);
const SPEED = mode === "flow" ? Number(a4 || 100) : 1;
const PORT = 9300 + Math.floor(Math.random() * 400);

const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${out}/prof`, "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0;
const pending = new Map();
const errors = [];
for (let i = 0; i < 60 && !ws; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
    const page = list.find((t) => t.type === "page");
    if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
  } catch { /* még indul */ }
  await sleep(200);
}
if (ws.readyState !== WebSocket.OPEN) await new Promise((r) => ws.addEventListener("open", r));
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/vibrate/.test(m.params.entry.text)) errors.push(m.params.entry.text + " " + (m.params.entry.url || ""));
});
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async (name) => {
  const r = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${out}/${name}.png`, Buffer.from(r.result.data, "base64"));
};
const click = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)}).click(), true)`);
const state = async () => JSON.parse(await ev(`JSON.stringify({
  eyebrow: document.getElementById('w-eyebrow').textContent,
  name: document.getElementById('w-name').textContent,
  sub: document.getElementById('w-sub').textContent,
  num: document.getElementById('ring-num').textContent,
  label: document.getElementById('ring-label').textContent,
  block: document.getElementById('w-block').textContent,
  round: document.getElementById('st-round').textContent,
  ex: document.getElementById('st-ex').textContent,
  left: document.getElementById('w-remaining').textContent,
  next: document.getElementById('next-name').textContent,
  cls: document.getElementById('workout').className,
  done: !document.getElementById('done').hidden,
})`));

await send("Page.enable"); await send("Runtime.enable"); await send("Log.enable");
await send("Emulation.setDeviceMetricsOverride", { width: vw, height: vh, deviceScaleFactor: 2, mobile: true });
const speedHook = SPEED !== 1
  ? `const real = Date.now.bind(Date); const t0 = real(); Date.now = () => t0 + (real() - t0) * ${SPEED};`
  : "";
// SAFE=47,34 környezeti változóval a telepített iPhone-app biztonsági sávjait szimulálja (felső, alsó px)
const [safeT, safeB] = (process.env.SAFE || "0,0").split(",").map(Number);
const safeHook = safeT || safeB
  ? `document.addEventListener("DOMContentLoaded", () => { const r = document.documentElement.style; r.setProperty("--safe-t", "${safeT}px"); r.setProperty("--safe-b", "${safeB}px"); });`
  : "";
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `(() => { ${speedHook} ${safeHook} window.__speech = 0; if (window.speechSynthesis) speechSynthesis.speak = () => { window.__speech++; }; localStorage.clear(); })();`,
});
await send("Page.navigate", { url });
await sleep(1500);

async function stepUntil(pred, max = 200) {
  for (let k = 0; k < max; k++) {
    const s = await state();
    if (pred(s)) return s;
    await click("#next-btn");
    await sleep(40);
  }
  throw new Error("nem értem el az állapotot");
}

if (mode === "shots") {
  await shot("01_home");
  await ev(`window.scrollTo(0, document.body.scrollHeight)`); await sleep(250); await shot("02_home_bottom");
  await ev(`window.scrollTo(0, 0)`);
  await click("#start-btn"); await sleep(700); await shot("03_prep_intro");
  await click("#next-btn"); await sleep(500); await shot("04_work_warmup");
  await stepUntil((s) => s.cls.includes("is-intro") && s.name === "Mobilitás"); await sleep(500); await shot("05_block_intro");
  await click("#next-btn"); await sleep(500); await shot("06_work_mobility");
  await ev(`new Promise(r => setTimeout(r, 1200))`);
  await click("#next-btn"); await sleep(500); await shot("07_rest_mobility");
  await stepUntil((s) => s.name === "Burpee" && !s.cls.includes("is-rest")); await sleep(500); await shot("08_work_fatburner");
  await stepUntil((s) => s.name === "Deep Breathing"); await sleep(600);
  await click("#play-btn"); await sleep(400); await shot("09_paused_last");
  await click("#play-btn"); await sleep(200);
  await click("#exit-btn"); await sleep(400); await shot("10_exit_sheet");
  await click("#exit-cancel"); await sleep(200);
  await click("#next-btn"); await sleep(800); await shot("11_done");
} else {
  const version = Number(a6 || 60);
  await ev(`(document.querySelectorAll('#version-seg button')[${[60, 75, 90].indexOf(version)}].click(), true)`);
  await click("#start-btn");
  const seen = [];
  let last = "";
  const until = Date.now() + Number(a5 || 40) * 1000;
  while (Date.now() < until) {
    const s = await state();
    if (s.done) {
      seen.push("KÉSZ " + await ev(`document.getElementById('done-time').textContent + ' | ' + [...document.querySelectorAll('#done-blocks li')].map(li => li.textContent.trim().replace(/\\s+/g,' ')).join(' | ')`));
      break;
    }
    const key = `${s.cls.replace(/view ?/, "").trim() || "work"} | ${s.eyebrow} | ${s.name} | ${s.label} | kör ${s.round} | ${s.ex}`;
    if (key !== last) { seen.push(`${key} | ${s.left}`); last = key; }
    await sleep(15);
  }
  seen.push(`beszédhívások: ${await ev("window.__speech")}`);
  writeFileSync(`${out}/flow.txt`, seen.join("\n") + "\n");
}
console.log("HIBÁK:", errors.length ? errors.join("\n") : "nincs");
ws.close(); chrome.kill();
