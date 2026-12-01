import { PLAN, BLOCKS, WEEK, PROGRESSION, NOTES, BLOCK_TRANSITION, PREP } from "./plan.js?v=2.0.1";

const APP_VERSION = "2.0.1";
const $ = (id) => document.getElementById(id);
const CIRC = 2 * Math.PI * 54; // a gyűrű kerülete (r = 54 a 120-as viewBoxban)
const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* ================= Beállítások és előzmények ================= */

const SETTINGS_KEY = "tabata.settings";
const HISTORY_KEY = "tabata.history";
const DEFAULTS = {
  version: PLAN.defaultVersion,
  blocks: Object.fromEntries(BLOCKS.map((b) => [b.id, true])),
  beep: true,
};

function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
    const merged = { ...DEFAULTS, ...s, blocks: { ...DEFAULTS.blocks, ...(s.blocks || {}) } };
    if (!PLAN.versions.includes(merged.version)) merged.version = PLAN.defaultVersion;
    delete merged.voice; // v1-es beállítás, már nincs bemondás
    return merged;
  } catch {
    return structuredClone(DEFAULTS);
  }
}
let settings = loadSettings();
const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch { return []; }
}

/* ================= Az edzés lépései ================= */

// Lépés: { kind: "prep" | "work" | "rest", block, dur, ... }
// Munka-lépés: gyakorlat (ex), kör (round/rounds), sorszám a blokkon belül (index/count).
// "upcoming": a következő munka-lépés. "intro": blokk-bemutató (az edzés eleje és a blokkváltó pihenő).
function buildSteps(version, enabled) {
  const blocks = BLOCKS.filter((b) => enabled[b.id]);
  const steps = [];
  blocks.forEach((b, bi) => {
    const rounds = b.rounds[version] ?? 1;
    for (let r = 1; r <= rounds; r++) {
      b.exercises.forEach((ex, ei) => {
        steps.push({ kind: "work", block: b, ex, round: r, rounds, index: ei + 1, count: b.exercises.length, dur: ex.dur || b.work });
        const lastInBlock = r === rounds && ei === b.exercises.length - 1;
        if (lastInBlock && bi === blocks.length - 1) return;
        const rest = lastInBlock ? Math.max(b.rest, BLOCK_TRANSITION) : b.rest;
        if (rest > 0) steps.push({ kind: "rest", block: b, dur: rest });
      });
    }
  });
  if (steps.length) steps.unshift({ kind: "prep", block: steps[0].block, dur: PREP });
  let nextWork = null;
  for (let i = steps.length - 1; i >= 0; i--) {
    const s = steps[i];
    s.upcoming = nextWork;
    if (s.kind !== "work") s.intro = s.kind === "prep" || (nextWork && nextWork.block !== s.block);
    if (s.kind === "work") nextWork = s;
  }
  return steps;
}

const sumDur = (steps) => steps.reduce((a, s) => a + s.dur, 0);

function fmtClock(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? `${h}:${String(m).padStart(2, "0")}` : String(m)) + `:${String(s).padStart(2, "0")}`;
}

function blockSummary(b, version) {
  const rounds = b.rounds[version] ?? 1;
  const n = `${b.exercises.length} gyakorlat`;
  if (b.rest > 0) return `${n} · ${rounds} kör · ${b.work} mp munka, ${b.rest} mp ${b.restLabel.toLowerCase()}`;
  if (rounds > 1) return `${n} · ${rounds} kör · ${b.work} mp gyakorlatonként`;
  return `${b.exercises.length} nyújtás, egyenként 1-2 perc`;
}

/* ================= Sípszó ================= */

let audioCtx = null;
function unlockAudio() {
  // iPhone: "playback" módban néma kapcsolóval is szól (Safari 17+)
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* nem támogatott */ }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!audioCtx) audioCtx = new AC();
  audioCtx.resume?.();
  const buf = audioCtx.createBuffer(1, 1, 22050);
  const src = audioCtx.createBufferSource();
  src.buffer = buf; src.connect(audioCtx.destination); src.start(0);
}

function tone(freq, dur, delay = 0, vol = 0.3) {
  if (!settings.beep || !audioCtx) return;
  const t = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}

const sound = {
  count: () => tone(880, 0.13),
  work: () => tone(1320, 0.55, 0, 0.34),
  rest: () => tone(620, 0.4),
  side: () => { tone(990, 0.11); tone(990, 0.11, 0.18); },
  end: () => { tone(880, 0.22); tone(1100, 0.22, 0.26); tone(1320, 0.7, 0.52); },
};
const vibrate = (p) => { try { navigator.vibrate?.(p); } catch { /* nem támogatott */ } };

/* ================= Képernyő ébren tartása ================= */

let wakeLock = null;
async function keepAwake() {
  try {
    if ("wakeLock" in navigator && document.visibilityState === "visible") {
      wakeLock = await navigator.wakeLock.request("screen");
    }
  } catch { /* nem támogatott vagy elutasítva */ }
}
function releaseAwake() {
  wakeLock?.release?.().catch(() => {});
  wakeLock = null;
}

/* ================= Edzésmotor ================= */

const W = {
  steps: [], i: 0, start: 0, active: false, paused: false, pauseAt: 0, pausedTotal: 0,
  startedAt: 0, lastSec: null, switched: false, visited: new Set(), blockSec: {},
  timer: null, raf: 0, segs: [], total: 0, shownKey: "",
};

const nowRef = () => (W.paused ? W.pauseAt : Date.now());
const stepElapsed = () => Math.max(0, (nowRef() - W.start) / 1000);

function startWorkout() {
  const steps = buildSteps(settings.version, settings.blocks);
  if (!steps.length) return;
  unlockAudio();
  Object.assign(W, {
    steps, i: 0, active: true, paused: false, pausedTotal: 0, startedAt: Date.now(),
    visited: new Set(), blockSec: {}, shownKey: "",
  });
  show("workout");
  buildProgress();
  enterStep(0, Date.now());
  clearInterval(W.timer);
  W.timer = setInterval(tick, 100);
  cancelAnimationFrame(W.raf);
  W.raf = requestAnimationFrame(loop);
  keepAwake();
}

// Az előző lépésben töltött idő hozzáadása a blokkjához (a befejezőképernyőhöz)
function accountStep(until) {
  const s = W.steps[W.i];
  if (!s) return;
  const sec = Math.min(s.dur, Math.max(0, (until - W.start) / 1000));
  W.blockSec[s.block.id] = (W.blockSec[s.block.id] || 0) + sec;
}

function enterStep(i, t0, silent = false) {
  W.i = i; W.start = t0; W.lastSec = null; W.switched = false;
  const s = W.steps[i];
  if (s.kind === "work") W.visited.add(i);
  render();
  if (!silent) {
    if (s.kind === "work") { sound.work(); vibrate(250); }
    else if (s.kind === "rest") { sound.rest(); vibrate(120); }
  }
  draw(nowRef());
}

function tick() {
  if (!W.active || W.paused) return;
  const now = Date.now();
  let i = W.i, t0 = W.start;
  while (now >= t0 + W.steps[i].dur * 1000) {
    accountStepAt(i, t0, t0 + W.steps[i].dur * 1000);
    t0 += W.steps[i].dur * 1000;
    i++;
    if (i >= W.steps.length) return finish(true);
  }
  if (i !== W.i) {
    // háttérből visszatérve, lemaradás esetén csendben lépünk tovább
    enterStep(i, t0, now - t0 > 1500);
    return;
  }

  const s = W.steps[W.i];
  const elapsed = (now - W.start) / 1000;
  const secLeft = Math.ceil(s.dur - elapsed - 0.001);
  if (secLeft !== W.lastSec) {
    if (W.lastSec !== null && secLeft >= 1 && secLeft <= 3) sound.count();
    W.lastSec = secLeft;
  }
  if (s.kind === "work" && s.ex.switch && !W.switched && elapsed >= s.dur / 2) {
    W.switched = true;
    sound.side(); vibrate([80, 60, 80]);
  }
}

function accountStepAt(i, start, until) {
  const s = W.steps[i];
  const sec = Math.min(s.dur, Math.max(0, (until - start) / 1000));
  W.blockSec[s.block.id] = (W.blockSec[s.block.id] || 0) + sec;
}

/* ---------- Rajzolás ---------- */

function loop() {
  if (!W.active) return;
  draw(nowRef());
  W.raf = requestAnimationFrame(loop);
}

let lastPulse = null;
function draw(now) {
  const s = W.steps[W.i];
  if (!s) return;
  const elapsed = Math.min(s.dur, Math.max(0, (now - W.start) / 1000));
  const remaining = s.dur - elapsed;
  const secLeft = Math.max(0, Math.ceil(remaining - 0.001));

  const num = $("ring-num");
  const txt = secLeft > 60 ? fmtClock(secLeft) : String(secLeft);
  if (num.textContent !== txt) {
    num.textContent = txt;
    num.classList.toggle("long", txt.length > 2);
    if (!reduceMotion && !W.paused && secLeft <= 3 && secLeft >= 1 && lastPulse !== secLeft) {
      num.animate?.([{ transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
    }
    lastPulse = secLeft;
  }
  $("ring-fg").style.strokeDashoffset = String(CIRC * (1 - remaining / s.dur));

  let label = "";
  if (W.paused) label = "Megállítva";
  else if (s.kind === "prep") label = "Készülj";
  else if (s.kind === "rest") label = s.upcoming.block.restLabel;
  else if (s.ex.breath) {
    const [inh, exh] = s.ex.breath;
    label = elapsed % (inh + exh) < inh ? "Belégzés" : "Kilégzés";
  } else if (s.ex.switch) {
    label = s.ex.switch.labels[elapsed >= s.dur / 2 ? 1 : 0];
  }
  const lab = $("ring-label");
  if (lab.textContent !== label) lab.textContent = label;

  const done = W.steps.slice(0, W.i).reduce((a, x) => a + x.dur, 0) + elapsed;
  const left = `még ${fmtClock(W.total - done)}`;
  const leftEl = $("w-remaining");
  if (leftEl.textContent !== left) leftEl.textContent = left;
  for (const seg of W.segs) {
    const f = Math.min(1, Math.max(0, (done - seg.from) / seg.len));
    seg.el.style.width = `${(f * 100).toFixed(2)}%`;
  }
}

function buildProgress() {
  W.total = sumDur(W.steps);
  const box = $("progress");
  box.replaceChildren();
  W.segs = [];
  let from = 0;
  for (const b of BLOCKS) {
    const len = sumDur(W.steps.filter((s) => s.block === b));
    if (!len) continue;
    const span = document.createElement("span");
    span.style.setProperty("--w", String(len));
    span.style.setProperty("--bc", b.color);
    const fill = document.createElement("i");
    span.appendChild(fill);
    box.appendChild(span);
    W.segs.push({ el: fill, from, len });
    from += len;
  }
}

const photo = (ex) => `img/photo/${ex.id}.webp`;
function setMedia(el, ex) {
  if (el.dataset.id === ex.id) return;
  el.dataset.id = ex.id;
  const img = new Image();
  img.alt = `${ex.name}: kiinduló és végső helyzet`;
  img.decoding = "async";
  img.src = photo(ex);
  el.replaceChildren(img);
}

function render() {
  const s = W.steps[W.i];
  const shown = s.kind === "work" ? s : s.upcoming;
  const b = shown.block;
  const view = $("workout");
  const intro = !!s.intro;
  view.style.setProperty("--c", b.color);
  view.classList.toggle("is-rest", s.kind !== "work");
  view.classList.toggle("is-intro", intro);

  $("w-block").textContent = b.name;

  // Fejléc: blokk-bemutatónál a blokk neve, különben a gyakorlaté
  const eyebrow = s.kind === "prep" ? "Első blokk" : intro ? "Következő blokk" : s.kind === "rest" ? "Következik" : "";
  $("w-eyebrow").textContent = eyebrow;
  $("w-name").textContent = intro ? b.name : shown.ex.name;
  $("w-sub").textContent = intro ? blockSummary(b, settings.version) : shown.ex.hu;

  setMedia($("w-media"), shown.ex);

  $("st-round").textContent = `${shown.round}/${shown.rounds}`;
  $("st-ex").textContent = `${shown.index}/${shown.count}`;
  $("st-rest-row").hidden = !b.rest;
  $("st-rest-label").textContent = b.restLabel;
  $("st-rest").textContent = `${b.rest} mp`;

  $("w-cues").replaceChildren(...shown.ex.cues.map((c) => Object.assign(document.createElement("li"), { textContent: c })));
  $("w-tip").textContent = shown.ex.tip || "";
  $("w-intro-name").textContent = shown.ex.name;
  $("w-intro-hu").textContent = shown.ex.hu;

  const nx = shown.upcoming;
  if (!nx) {
    $("next-label").textContent = "Utána";
    $("next-name").textContent = "vége az edzésnek";
  } else if (nx.block !== b) {
    $("next-label").textContent = "Utána";
    $("next-name").textContent = `új blokk: ${nx.block.name}`;
  } else {
    $("next-label").textContent = "Utána";
    $("next-name").textContent = nx.round !== shown.round ? `${nx.round}. kör, ${nx.ex.name}` : nx.ex.name;
  }

  // áttűnés, ha más gyakorlat vagy blokk kerül a képernyőre
  const key = `${intro ? "intro-" + b.id : ""}${shown.ex.id}`;
  if (key !== W.shownKey) {
    if (W.shownKey && !reduceMotion) $("w-main").animate?.([{ opacity: 0.15 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
    W.shownKey = key;
    $("w-main").scrollTop = 0;
  }
  setPlayIcon();
}

function setPlayIcon() {
  $("play-use").setAttribute("href", W.paused ? "#i-play" : "#i-pause");
  $("play-btn").classList.toggle("is-play", W.paused);
  $("play-btn").setAttribute("aria-label", W.paused ? "Folytatás" : "Megállítás");
  $("workout").classList.toggle("is-paused", W.paused);
}

function pause() {
  if (!W.active || W.paused) return;
  W.paused = true; W.pauseAt = Date.now();
  setPlayIcon();
  draw(W.pauseAt);
}
function resume() {
  if (!W.active || !W.paused) return;
  unlockAudio();
  const d = Date.now() - W.pauseAt;
  W.start += d; W.pausedTotal += d; W.paused = false;
  keepAwake();
  setPlayIcon();
}
const togglePause = () => (W.paused ? resume() : pause());

function goTo(i) {
  if (!W.active) return;
  const now = nowRef();
  accountStep(now);
  if (i >= W.steps.length) return finish(true);
  i = Math.max(0, i);
  const t0 = W.paused ? W.pauseAt : Date.now();
  enterStep(i, t0, W.paused);
}

function goPrev() {
  if (stepElapsed() > 3) return goTo(W.i);
  for (let j = W.i - 1; j >= 0; j--) if (W.steps[j].kind !== "rest") return goTo(j);
  goTo(0);
}

function stopEngine() {
  W.active = false;
  clearInterval(W.timer);
  cancelAnimationFrame(W.raf);
  releaseAwake();
}

function trainedSeconds() {
  return Math.round((nowRef() - W.startedAt - W.pausedTotal) / 1000);
}

function saveHistory(completed) {
  const sec = trainedSeconds();
  if (!completed && sec < 60) return;
  const h = loadHistory();
  h.unshift({ at: new Date().toISOString(), version: settings.version, sec, completed, ex: W.visited.size });
  localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(0, 60)));
}

function finish(completed) {
  if (!W.active) return;
  const sec = trainedSeconds();
  saveHistory(completed);
  stopEngine();
  if (completed) { sound.end(); vibrate([200, 100, 200]); }
  $("done-time").textContent = fmtClock(sec);
  $("done-blocks").replaceChildren(...BLOCKS.filter((b) => (W.blockSec[b.id] || 0) >= 1).map((b) => {
    const li = document.createElement("li");
    li.style.setProperty("--c", b.color);
    li.innerHTML = `<span class="block-name"><span class="dot"></span>${b.name}</span><span class="num">${fmtClock(W.blockSec[b.id])}</span>`;
    return li;
  }));
  show("done");
}

/* ---------- Kilépés ---------- */

let resumeAfterSheet = false;
function openExit() {
  resumeAfterSheet = W.active && !W.paused;
  pause();
  $("exit-sheet").hidden = false;
}
function closeExit(confirmEnd) {
  $("exit-sheet").hidden = true;
  if (confirmEnd) {
    accountStep(nowRef());
    saveHistory(false);
    stopEngine();
    renderHome();
    show("home");
  } else if (resumeAfterSheet) {
    resume();
  }
}

/* ================= Kezdőlap ================= */

function show(id) {
  for (const v of document.querySelectorAll(".view")) v.hidden = v.id !== id;
  window.scrollTo(0, 0);
}

function renderHome() {
  $("plan-subtitle").textContent = PLAN.subtitle;
  $("plan-notes").textContent = NOTES;
  $("opt-beep").checked = settings.beep;
  $("version-info").textContent = `v${APP_VERSION}`;

  const seg = $("version-seg");
  seg.replaceChildren(...PLAN.versions.map((v) => {
    const btn = document.createElement("button");
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(v === settings.version));
    btn.innerHTML = `<b>${v}</b><span>perc</span>`;
    btn.onclick = () => { settings.version = v; saveSettings(); renderHome(); };
    return btn;
  }));

  // blokkonkénti idő a teljes tervből, hogy kikapcsolt blokknál is látszódjon
  const all = buildSteps(settings.version, DEFAULTS.blocks);
  $("block-list").replaceChildren(...BLOCKS.map((b) => {
    const on = settings.blocks[b.id];
    const li = document.createElement("li");
    li.className = on ? "" : "off";
    li.style.setProperty("--c", b.color);
    const min = Math.round(sumDur(all.filter((s) => s.block === b && s.kind !== "prep")) / 60);
    li.innerHTML = `
      <div class="block-row">
        <button class="check" role="checkbox" aria-checked="${on}" aria-label="${b.name}"><svg><use href="#i-check"/></svg></button>
        <span class="block-name"><span class="dot"></span>${b.name}</span>
        <span class="block-min">${min}<small>perc</small></span>
      </div>
      <details class="block-detail">
        <summary>${blockSummary(b, settings.version)}<svg class="chev"><use href="#i-chev"/></svg></summary>
        <ol>${b.exercises.map((e) => `<li>${e.name} <span class="muted">- ${e.hu}</span></li>`).join("")}</ol>
      </details>`;
    const toggle = () => { settings.blocks[b.id] = !settings.blocks[b.id]; saveSettings(); renderHome(); };
    li.querySelector(".check").onclick = toggle;
    li.querySelector(".block-name").onclick = toggle;
    return li;
  }));

  const steps = buildSteps(settings.version, settings.blocks);
  $("total-time").textContent = steps.length ? `${Math.round(sumDur(steps) / 60)} perc` : "-";
  $("start-btn").disabled = !steps.length;

  $("week-table").innerHTML = WEEK.map(([d, p]) => `<tr><td>${d}</td><td>${p}</td></tr>`).join("");
  $("prog-table").innerHTML = PROGRESSION.map(([w, i, t]) => `<tr><td>${w}</td><td>${i}, ${t}</td></tr>`).join("");

  const h = loadHistory();
  $("history-box").hidden = !h.length;
  const df = new Intl.DateTimeFormat("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  $("history-list").innerHTML = h.slice(0, 12).map((e) =>
    `<li><span>${df.format(new Date(e.at))} · ${e.version} perces${e.completed ? "" : ", félbehagyva"}</span><span class="num">${fmtClock(e.sec)}</span></li>`
  ).join("");
}

/* ================= Események ================= */

$("start-btn").onclick = startWorkout;
$("opt-beep").onchange = (e) => { settings.beep = e.target.checked; saveSettings(); };
$("play-btn").onclick = togglePause;
$("ring-wrap").onclick = togglePause;
$("next-btn").onclick = () => goTo(W.i + 1);
$("prev-btn").onclick = goPrev;
$("exit-btn").onclick = openExit;
$("exit-cancel").onclick = () => closeExit(false);
$("exit-confirm").onclick = () => closeExit(true);
$("done-btn").onclick = () => { renderHome(); show("home"); };

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && W.active) {
    audioCtx?.resume?.();
    keepAwake();
    tick();
  }
});

renderHome();

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
