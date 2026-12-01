import { PLAN, BLOCKS, WEEK, PROGRESSION, NOTES, BLOCK_TRANSITION, PREP } from "./plan.js";

const APP_VERSION = "1.0.0";
const $ = (id) => document.getElementById(id);
const CIRC = 2 * Math.PI * 52; // a gyűrű kerülete (r = 52)

/* ================= Beállítások és előzmények ================= */

const SETTINGS_KEY = "tabata.settings";
const HISTORY_KEY = "tabata.history";
const DEFAULTS = {
  version: PLAN.defaultVersion,
  blocks: Object.fromEntries(BLOCKS.map((b) => [b.id, true])),
  beep: true,
  voice: true,
};

function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
    const merged = { ...DEFAULTS, ...s, blocks: { ...DEFAULTS.blocks, ...(s.blocks || {}) } };
    if (!PLAN.versions.includes(merged.version)) merged.version = PLAN.defaultVersion;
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

// Egy lépés: { kind: "prep" | "work" | "rest", block, dur, ... }
// A munka-lépésnek van gyakorlata (ex), köre (round/rounds) és sorszáma a blokkon belül (index/count).
// Minden lépés "upcoming" mezője a következő munka-lépés: pihenőben ezt mutatjuk, munkában a "Következő" sávban.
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
    steps[i].upcoming = nextWork;
    if (steps[i].kind === "work") nextWork = steps[i];
  }
  return steps;
}

const sumDur = (steps) => steps.reduce((a, s) => a + s.dur, 0);

function fmtClock(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const mm = h ? String(m).padStart(2, "0") : String(m);
  return (h ? `${h}:` : "") + `${mm}:${String(s).padStart(2, "0")}`;
}

/* ================= Hang: sípolás és bemondás ================= */

let audioCtx = null;
function unlockAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!audioCtx) audioCtx = new AC();
  audioCtx.resume?.();
  // iOS: egy néma hang lejátszása a felhasználói érintésben "feloldja" a hangot
  const buf = audioCtx.createBuffer(1, 1, 22050);
  const src = audioCtx.createBufferSource();
  src.buffer = buf; src.connect(audioCtx.destination); src.start(0);
}

function tone(freq, dur, delay = 0, vol = 0.28) {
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
  count: () => tone(880, 0.12),
  work: () => tone(1320, 0.5, 0, 0.32),
  rest: () => tone(660, 0.35),
  side: () => { tone(990, 0.1); tone(990, 0.1, 0.17); },
  end: () => { tone(880, 0.2); tone(1100, 0.2, 0.24); tone(1320, 0.6, 0.48); },
};

const vibrate = (p) => { try { navigator.vibrate?.(p); } catch { /* nem támogatott */ } };

let huVoice = null;
function pickVoice() {
  const voices = window.speechSynthesis?.getVoices() || [];
  huVoice = voices.find((v) => v.lang?.toLowerCase().startsWith("hu")) || null;
}
if ("speechSynthesis" in window) {
  pickVoice();
  speechSynthesis.addEventListener?.("voiceschanged", pickVoice);
}

function say(text) {
  if (!settings.voice || !text || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/’/g, "'"));
  u.lang = "hu-HU";
  if (huVoice) u.voice = huVoice;
  u.rate = 1;
  speechSynthesis.speak(u);
}
const hush = () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); };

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
  startedAt: 0, lastSec: null, switched: false, announcedNext: false, visited: new Set(),
  timer: null, segs: [],
};

function announcement(next, prev) {
  if (!next) return "";
  const name = next.ex.name;
  if (!prev || prev.block !== next.block) return `Következő blokk: ${next.block.name}. ${name}.`;
  if (next.round !== prev.round) {
    return next.round === next.rounds ? `Utolsó kör. ${name}.` : `${next.round}. kör. ${name}.`;
  }
  return `Következik: ${name}.`;
}

function prevWork(i) {
  for (let j = i - 1; j >= 0; j--) if (W.steps[j].kind === "work") return W.steps[j];
  return null;
}

function cueStepStart(s, i) {
  if (s.kind === "prep") {
    say(`Készülj. Első gyakorlat: ${s.upcoming.ex.name}.`);
  } else if (s.kind === "rest") {
    sound.rest(); vibrate(120);
    say(announcement(s.upcoming, prevWork(i)));
  } else {
    sound.work(); vibrate(250);
  }
}

function startWorkout() {
  const steps = buildSteps(settings.version, settings.blocks);
  if (!steps.length) return;
  unlockAudio();
  Object.assign(W, {
    steps, active: true, paused: false, pausedTotal: 0, startedAt: Date.now(), visited: new Set(),
  });
  show("workout");
  buildProgress();
  enterStep(0, Date.now());
  clearInterval(W.timer);
  W.timer = setInterval(tick, 100);
  keepAwake();
}

function enterStep(i, t0, silent = false) {
  W.i = i; W.start = t0; W.lastSec = null; W.switched = false; W.announcedNext = false;
  const s = W.steps[i];
  if (s.kind === "work") W.visited.add(i);
  render();
  if (!silent) cueStepStart(s, i);
  update(Math.max(Date.now(), t0));
}

function tick() {
  if (!W.active || W.paused) return;
  const now = Date.now();
  let i = W.i, t0 = W.start;
  while (now >= t0 + W.steps[i].dur * 1000) {
    t0 += W.steps[i].dur * 1000;
    i++;
    if (i >= W.steps.length) return finish(true);
  }
  if (i !== W.i) {
    // ha a háttérből térünk vissza és lemaradtunk, ne mondjunk be elavult dolgot
    enterStep(i, t0, now - t0 > 1500);
    return;
  }
  update(now);
}

function update(now) {
  const s = W.steps[W.i];
  const elapsed = Math.max(0, (now - W.start) / 1000);
  const remaining = Math.max(0, s.dur - elapsed);
  const secLeft = Math.ceil(remaining - 0.001);

  // visszaszámláló hangok az utolsó 3 másodpercben
  if (secLeft !== W.lastSec) {
    if (W.lastSec !== null && secLeft >= 1 && secLeft <= 3 && !W.paused) sound.count();
    W.lastSec = secLeft;
  }

  let label;
  if (s.kind === "prep") label = "készülj";
  else if (s.kind === "rest") label = s.upcoming.block.restLabel.toLowerCase();
  else label = "munka";

  if (s.kind === "work") {
    const ex = s.ex;
    if (ex.switch) {
      if (!W.switched && elapsed >= s.dur / 2) {
        W.switched = true;
        if (!W.paused) { sound.side(); vibrate([80, 60, 80]); say(ex.switch.say); }
      }
      label = ex.switch.labels[W.switched ? 1 : 0];
    }
    if (ex.breath) {
      const [inh, exh] = ex.breath;
      label = elapsed % (inh + exh) < inh ? "belégzés" : "kilégzés";
    }
    // szünet nélküli váltásnál (bemelegítés, levezetés) előre szólunk
    const next = W.steps[W.i + 1];
    if (!W.announcedNext && next && next.kind === "work" && s.dur > 12 && remaining <= 7) {
      W.announcedNext = true;
      if (!W.paused) say(announcement(next, s));
    }
  }

  // gyűrű
  const num = $("ring-num");
  const txt = secLeft > 60 ? fmtClock(secLeft) : String(secLeft);
  if (num.textContent !== txt) num.textContent = txt;
  num.classList.toggle("long", txt.length > 2);
  $("ring-fg").style.strokeDashoffset = String(CIRC * (1 - remaining / s.dur));
  $("ring-label").textContent = W.paused ? "szünet" : label;

  // hátralévő teljes idő és haladásjelző
  const done = W.steps.slice(0, W.i).reduce((a, x) => a + x.dur, 0) + Math.min(elapsed, s.dur);
  $("w-remaining").textContent = fmtClock(W.total - done);
  for (const seg of W.segs) {
    const f = Math.min(1, Math.max(0, (done - seg.from) / seg.len));
    seg.el.style.width = `${(f * 100).toFixed(2)}%`;
  }
}

function buildProgress() {
  W.total = sumDur(W.steps);
  const box = $("progress");
  box.innerHTML = "";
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

function mediaSrc(ex) {
  return ex.photo ? `img/photo/${ex.id}.jpg` : `img/fig/${ex.id}.svg`;
}
function setMedia(el, ex) {
  if (el.dataset.id === ex.id) return;
  el.dataset.id = ex.id;
  el.classList.toggle("fig", !ex.photo);
  const img = new Image();
  img.alt = ex.name;
  img.decoding = "async";
  img.src = mediaSrc(ex);
  el.replaceChildren(img);
}

function render() {
  const s = W.steps[W.i];
  const shown = s.kind === "work" ? s : s.upcoming;
  const b = shown.block;
  const view = $("workout");
  view.style.setProperty("--c", b.color);
  view.classList.toggle("is-rest", s.kind !== "work");

  $("w-plan-title").textContent = PLAN.title;
  $("w-badge").textContent = b.name;
  $("w-count").textContent = `${shown.index}/${shown.count}`;

  const up = $("w-upnext");
  up.hidden = s.kind === "work";
  if (s.kind === "prep") up.textContent = "Első gyakorlat";
  else if (s.kind === "rest") up.textContent = s.block !== b ? "Következő blokk" : "Következik";

  $("w-name").textContent = shown.ex.name;
  $("w-hu").textContent = shown.ex.hu;
  setMedia($("w-media"), shown.ex);

  $("st-work").textContent = `${shown.dur} mp`;
  $("st-rest-label").textContent = b.restLabel;
  $("st-rest").textContent = b.rest ? `${b.rest} mp` : "-";
  $("st-round").textContent = `${shown.round}/${shown.rounds}`;

  $("w-cues").replaceChildren(...shown.ex.cues.map((c) => Object.assign(document.createElement("li"), { textContent: c })));
  $("w-tip").textContent = shown.ex.tip || "";

  const nx = shown.upcoming;
  const bar = $("next-bar");
  bar.classList.toggle("finish", !nx);
  if (nx) {
    $("next-label").textContent = nx.block !== b ? `Következő blokk: ${nx.block.name}` : "Következő gyakorlat:";
    $("next-name").textContent = nx.round !== shown.round && nx.block === b ? `${nx.round}. kör · ${nx.ex.name}` : nx.ex.name;
    const th = $("next-thumb");
    th.classList.toggle("fig", !nx.ex.photo);
    setMedia(th, nx.ex);
  } else {
    $("next-label").textContent = "Utolsó gyakorlat";
    $("next-name").textContent = "Utána: edzés vége";
    $("next-thumb").replaceChildren();
    delete $("next-thumb").dataset.id;
  }
  $("w-main").scrollTop = 0;
  setPlayIcon();
}

function setPlayIcon() {
  $("play-icon").innerHTML = W.paused
    ? '<path d="M8 5v14l11-7z"/>'
    : '<path d="M8 5h3v14H8zM13 5h3v14h-3z"/>';
  $("play-btn").setAttribute("aria-label", W.paused ? "Folytatás" : "Szünet");
  $("workout").classList.toggle("is-paused", W.paused);
}

function togglePause() {
  if (!W.active) return;
  unlockAudio();
  if (W.paused) {
    const d = Date.now() - W.pauseAt;
    W.start += d; W.pausedTotal += d; W.paused = false;
    keepAwake();
  } else {
    W.paused = true; W.pauseAt = Date.now();
    hush();
  }
  setPlayIcon();
  update(W.paused ? W.pauseAt : Date.now());
}

function goTo(i) {
  if (i >= W.steps.length) return finish(true);
  i = Math.max(0, i);
  hush();
  const now = Date.now();
  if (W.paused) W.pauseAt = now;
  enterStep(i, now, W.paused);
}

function goPrev() {
  const elapsed = ((W.paused ? W.pauseAt : Date.now()) - W.start) / 1000;
  if (elapsed > 3) return goTo(W.i);
  for (let j = W.i - 1; j >= 0; j--) {
    if (W.steps[j].kind !== "rest") return goTo(j);
  }
  goTo(0);
}

function stopEngine() {
  W.active = false;
  clearInterval(W.timer);
  hush();
  releaseAwake();
}

function trainedSeconds() {
  const end = W.paused ? W.pauseAt : Date.now();
  return Math.round((end - W.startedAt - W.pausedTotal) / 1000);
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
  if (completed) {
    sound.end(); vibrate([200, 100, 200]);
    say("Edzés vége. Szép munka!");
  }
  $("done-time").textContent = fmtClock(sec);
  $("done-ex").textContent = String(W.visited.size);
  show("done");
}

function exitWorkout() {
  const wasPaused = W.paused;
  if (!wasPaused) togglePause();
  if (confirm("Kilépsz az edzésből? Az eddigi idő bekerül az előzményekbe.")) {
    saveHistory(false);
    stopEngine();
    renderHome();
    show("home");
  } else if (!wasPaused) {
    togglePause();
  }
}

/* ================= Kezdőképernyő ================= */

function show(id) {
  for (const v of document.querySelectorAll(".view")) v.hidden = v.id !== id;
  window.scrollTo(0, 0);
}

function blockDetail(b, version) {
  const rounds = b.rounds[version] ?? 1;
  if (b.rest > 0) return `${b.work} mp munka / ${b.rest} mp ${b.restLabel.toLowerCase()} · ${rounds} kör`;
  if (rounds > 1) return `${b.work} mp gyakorlatonként · ${rounds} kör`;
  return `${b.exercises.length} nyújtás, 1-2 perc gyakorlatonként`;
}

function renderHome() {
  $("plan-title").textContent = PLAN.title;
  $("plan-subtitle").textContent = PLAN.subtitle;
  $("plan-notes").textContent = NOTES;
  $("opt-beep").checked = settings.beep;
  $("opt-voice").checked = settings.voice;
  $("version-info").textContent = `v${APP_VERSION}`;

  // időtartam-választó
  const seg = $("version-seg");
  seg.replaceChildren(...PLAN.versions.map((v) => {
    const btn = document.createElement("button");
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(v === settings.version));
    btn.innerHTML = `<b>${v}</b><span>perc</span>`;
    btn.onclick = () => { settings.version = v; saveSettings(); renderHome(); };
    return btn;
  }));

  // blokkok (időtartam mindig a teljes tervből, hogy kikapcsolva is látszódjon)
  const all = buildSteps(settings.version, DEFAULTS.blocks);
  const list = $("block-list");
  list.replaceChildren(...BLOCKS.map((b) => {
    const on = settings.blocks[b.id];
    const li = document.createElement("li");
    li.className = on ? "" : "off";
    li.style.setProperty("--c", b.color);
    const min = Math.round(sumDur(all.filter((s) => s.block === b && s.kind !== "prep")) / 60);
    li.innerHTML = `
      <label class="block-row">
        <input type="checkbox" ${on ? "checked" : ""} aria-label="${b.name}">
        <span class="block-name"><span class="dot"></span>${b.name}</span>
        <span class="block-min">${min} perc</span>
      </label>
      <details class="block-detail">
        <summary>${blockDetail(b, settings.version)}</summary>
        <p>${b.note}</p>
        <ol>${b.exercises.map((e) => `<li>${e.name}</li>`).join("")}</ol>
      </details>`;
    li.querySelector("input").onchange = (e) => {
      settings.blocks[b.id] = e.target.checked; saveSettings(); renderHome();
    };
    return li;
  }));

  const steps = buildSteps(settings.version, settings.blocks);
  $("total-time").textContent = steps.length ? `${Math.round(sumDur(steps) / 60)} perc` : "-";
  $("start-btn").disabled = !steps.length;

  // heti beosztás, négyhetes terv
  $("week-table").innerHTML = WEEK.map(([d, p]) => `<tr><td>${d}</td><td>${p}</td></tr>`).join("");
  $("prog-table").innerHTML = PROGRESSION.map(([w, i, t]) => `<tr><td>${w}</td><td>${i} · ${t}</td></tr>`).join("");

  // előzmények
  const h = loadHistory();
  $("history-box").hidden = !h.length;
  const df = new Intl.DateTimeFormat("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  $("history-list").innerHTML = h.slice(0, 12).map((e) =>
    `<li><span>${df.format(new Date(e.at))} · ${e.version} perces${e.completed ? "" : " (megszakítva)"}</span><span class="num">${fmtClock(e.sec)}</span></li>`
  ).join("");
}

/* ================= Események ================= */

$("start-btn").onclick = startWorkout;
$("opt-beep").onchange = (e) => { settings.beep = e.target.checked; saveSettings(); };
$("opt-voice").onchange = (e) => { settings.voice = e.target.checked; saveSettings(); };
$("play-btn").onclick = togglePause;
$("ring-wrap").onclick = togglePause;
$("next-btn").onclick = () => goTo(W.i + 1);
$("next-bar").onclick = () => goTo(W.i + 1);
$("prev-btn").onclick = goPrev;
$("exit-btn").onclick = exitWorkout;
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
