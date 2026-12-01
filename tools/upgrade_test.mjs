// Frissítési teszt: régebbi verzióról az aktuálisra váltás ugyanazon a címen (localhost:8790), telepített service workerrel.
// Használat (a repó gyökeréből):
//   mkdir -p /tmp/upg && git worktree add /tmp/upg/old v2.0.1 && ln -sfn /tmp/upg/old /tmp/upg/site
//   node tools/upgrade_test.mjs /tmp/upg "$PWD" proba
//   git worktree remove --force /tmp/upg/old
// Elvárt kimenet: a 2. és 3. lépésben az aktuális verzió látszik, "hibák=nincs", és a cache neve az új verzióé.

// v1 -> v2 frissítés szimulálása: ugyanazon az originen előbb v1 fut (service workerrel), aztán kicseréljük v2-re.
import { spawn } from "node:child_process";
import { writeFileSync, unlinkSync, symlinkSync } from "node:fs";
const [S, v2dir, tag] = process.argv.slice(2);
const PORT = 9555 + Math.floor(Math.random() * 200);
const srv = spawn("/usr/bin/python3", ["-m", "http.server", "8790", "--bind", "127.0.0.1", "--directory", `${S}/site`], { stdio: "ignore" });
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new","--disable-gpu",`--remote-debugging-port=${PORT}`,`--user-data-dir=${S}/prof-${tag}`,"about:blank"], {stdio:"ignore"});
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
await sleep(800);
let ws; for (let i=0;i<60 && !ws;i++){ try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find(t=>t.type==="page"); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch {} await sleep(200); }
if (ws.readyState !== WebSocket.OPEN) await new Promise(r => ws.addEventListener("open", r));
let id=0; const pend=new Map(); let errs=[];
ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method==="Runtime.exceptionThrown") errs.push(m.params.exceptionDetails.exception?.description?.split("\n")[0]); });
const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});
const ev=async(x)=>(await send("Runtime.evaluate",{expression:x,awaitPromise:true,returnByValue:true})).result?.result?.value;
await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
const report = async (label) => {
  console.log(`${label}: verzió=${await ev("document.getElementById('version-info')?.textContent")} | blokksorok=${await ev("document.querySelectorAll('#block-list li').length")} | összesen=${await ev("document.getElementById('total-time')?.textContent")} | hibák=${errs.length ? errs.join(' / ') : 'nincs'}`);
  errs = [];
};
await send("Page.navigate",{url:"http://localhost:8790/"}); await sleep(3500);
await report("1. v1 betöltve");
console.log("   sw:", await ev("navigator.serviceWorker.ready.then(r => r.active.state)"), "| cache:", await ev("caches.keys().then(k=>k.join(','))"));
unlinkSync(`${S}/site`); symlinkSync(v2dir, `${S}/site`);
await send("Network.enable"); await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Page.reload", { ignoreCache: false }); await sleep(3500);
await report("2. első megnyitás v2 után");
let r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${S}/first_open_${tag}.png`, Buffer.from(r.result.data, "base64"));
await send("Page.reload", {}); await sleep(3500);
await report("3. második megnyitás");
console.log("   cache:", await ev("caches.keys().then(k=>k.join(','))"));
ws.close(); chrome.kill(); srv.kill();
