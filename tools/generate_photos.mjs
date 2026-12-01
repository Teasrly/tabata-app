// Gyakorlatfotók generálása OpenRouteren keresztül (Node 22+, függőség nélkül).
// A hívásminta a Deja icon factory OpenRouter-adapterét követi:
//   POST /chat/completions, modalities ["image","text"], image_config.aspect_ratio,
//   referenciaképek image_url részként, költség a usage.cost mezőből.
//
// A kulcs csak környezeti változóból jön (OPENROUTER_API_KEY), sehova nem íródik ki.
//
// Használat:
//   node tools/generate_photos.mjs character --model google/gemini-3-pro-image --n 3 --run char1
//   node tools/generate_photos.mjs exercise  --model google/gemini-3-pro-image --ids burpee,bear-crawl --n 2 \
//        --ref tools/out/char1/character-1.png --run bench1
//   node tools/generate_photos.mjs exercise  --all --n 2 --ref <karakterlap> --run full1
// Közös kapcsolók: --budget <USD> (alap 8, a futás összköltségére), --concurrency <n> (alap 3),
//                  --prompt-extra "<szöveg>" (gyakorlatonkénti pótlás, pl. újrageneráláskor)
//
// Kimenet: tools/out/<run>/<id>-<n>.png és tools/out/<run>/run.json (modell, prompt, költség).

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BRIEF = JSON.parse(readFileSync(join(ROOT, "tools/photo_brief.json"), "utf8"));
const API = "https://openrouter.ai/api/v1/chat/completions";

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
      out[k] = v;
    } else out._.push(a);
  }
  return out;
}

const opt = args(process.argv.slice(2));
const mode = opt._[0];
const key = process.env.OPENROUTER_API_KEY;
if (!key) { console.error("Hiányzik az OPENROUTER_API_KEY környezeti változó."); process.exit(1); }
if (!["character", "exercise"].includes(mode)) { console.error("Mód: character | exercise"); process.exit(1); }

const model = opt.model || "google/gemini-3-pro-image";
const n = Number(opt.n || 1);
const budget = Number(opt.budget || 8);
const concurrency = Number(opt.concurrency || 3);
const run = opt.run || `${mode}-${Date.now()}`;
const outDir = join(ROOT, "tools/out", run);
mkdirSync(outDir, { recursive: true });

const logPath = join(outDir, "run.json");
const log = existsSync(logPath) ? JSON.parse(readFileSync(logPath, "utf8")) : { run, items: [], costUsd: 0 };
const save = () => writeFileSync(logPath, JSON.stringify(log, null, 2));

function dataUrl(path) {
  const buf = readFileSync(path);
  const mime = path.endsWith(".png") ? "image/png" : path.endsWith(".webp") ? "image/webp" : "image/jpeg";
  return `data:${mime};base64,${buf.toString("base64")}`;
}

function exercisePrompt(ex) {
  const view = BRIEF.views[ex.view] || ex.view;
  const extra = opt["prompt-extra"] ? ` ${opt["prompt-extra"]}` : "";
  return `${BRIEF.master}\n\n${opt.ref ? BRIEF.useReference + "\n\n" : ""}Exercise: ${ex.name}. Camera: ${view} for both figures.\n` +
    `LEFT figure (phase A): ${ex.a}.\nRIGHT figure (phase B): ${ex.b}.${extra}`;
}

async function generate(prompt, refs) {
  const content = [{ type: "text", text: prompt }];
  for (const r of refs) content.push({ type: "image_url", image_url: { url: dataUrl(r) } });
  const body = {
    model,
    messages: [{ role: "user", content }],
    modalities: ["image", "text"],
    image_config: { aspect_ratio: "16:9" },
    // A felső korlát miatt az OpenRouter kisebb összeget foglal le kérésenként (egy kép kb. 1200 token).
    max_tokens: Number(opt["max-tokens"] || 8000),
    usage: { include: true },
  };
  for (let attempt = 1; attempt <= 3; attempt++) {
    const started = Date.now();
    let res;
    try {
      res = await fetch(API, {
        method: "POST",
        headers: { authorization: `Bearer ${key}`, "content-type": "application/json", "X-Title": "tabata-app photo tools" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(300_000),
      });
    } catch (e) {
      if (attempt === 3) throw e;
      continue;
    }
    if (res.status === 429 || res.status >= 500) {
      if (attempt === 3) throw new Error(`HTTP ${res.status}`);
      await new Promise((r) => setTimeout(r, 4000 * attempt));
      continue;
    }
    const json = await res.json();
    if (json.error) throw new Error(`OpenRouter: ${JSON.stringify(json.error).slice(0, 300)}`);
    const img = json.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    const cost = typeof json.usage?.cost === "number" ? json.usage.cost : 0;
    if (!img) return { bytes: null, cost, ms: Date.now() - started, note: String(json.choices?.[0]?.message?.content || "").slice(0, 200) };
    const b64 = img.slice(img.indexOf(",") + 1);
    return { bytes: Buffer.from(b64, "base64"), cost, ms: Date.now() - started };
  }
}

// Feladatlista
const jobs = [];
if (mode === "character") {
  for (let k = 1; k <= n; k++) jobs.push({ id: "character", k, prompt: BRIEF.character, refs: [] });
} else {
  const ids = opt.all ? BRIEF.exercises.map((e) => e.id) : String(opt.ids || "").split(",").filter(Boolean);
  const refs = opt.ref ? String(opt.ref).split(",").map((p) => resolve(p)) : [];
  for (const id of ids) {
    const ex = BRIEF.exercises.find((e) => e.id === id);
    if (!ex) { console.error(`Ismeretlen gyakorlat: ${id}`); process.exit(1); }
    for (let k = 1; k <= n; k++) jobs.push({ id, k, prompt: exercisePrompt(ex), refs });
  }
}

// Már elkészült fájlokat nem generálunk újra (folytatható futás)
const todo = jobs.filter((j) => !existsSync(join(outDir, `${j.id}-${j.k}.png`)));
console.log(`${run}: ${todo.length} kép (${jobs.length - todo.length} már kész), modell: ${model}, keret: ${budget} USD`);

let stop = false;
async function worker() {
  while (todo.length && !stop) {
    if (log.costUsd >= budget) { stop = true; console.log("Költségkeret elérve, leállok."); break; }
    const j = todo.shift();
    try {
      const r = await generate(j.prompt, j.refs);
      log.costUsd += r.cost;
      const file = `${j.id}-${j.k}.png`;
      if (r.bytes) writeFileSync(join(outDir, file), r.bytes);
      log.items.push({ id: j.id, k: j.k, file: r.bytes ? file : null, model, cost: r.cost, ms: r.ms, note: r.note, prompt: j.prompt });
      save();
      console.log(`${r.bytes ? "ok  " : "NINCS"} ${file}  ${(r.ms / 1000).toFixed(0)} s  ${r.cost.toFixed(3)} USD  (össz: ${log.costUsd.toFixed(2)})${r.note ? "  " + r.note : ""}`);
    } catch (e) {
      log.items.push({ id: j.id, k: j.k, file: null, model, error: String(e.message || e) });
      save();
      console.log(`HIBA ${j.id}-${j.k}: ${e.message || e}`);
    }
  }
}
await Promise.all(Array.from({ length: Math.min(concurrency, todo.length || 1) }, worker));
save();
console.log(`Kész. Futás összköltsége: ${log.costUsd.toFixed(2)} USD -> ${outDir}`);
