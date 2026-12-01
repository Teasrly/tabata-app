// Offline működés: az app minden fájlját eltároljuk a telefonon.
// Módosítás után a CACHE verziót emeld, különben a telefon a régit mutatja.
const CACHE = "tabata-v1";

const EXERCISES = [
  "jumping-jack", "arm-circles", "hip-circles", "squat-to-reach", "inchworm",
  "worlds-greatest-stretch", "hip-90-90", "deep-squat-pry", "thoracic-rotation", "cossack-squat", "downdog-cobra",
  "squat-knee-drive", "pushup-rotation", "reverse-lunge-reach", "bear-crawl", "glute-bridge-march",
  "burpee", "mountain-climbers", "skater-jumps", "kick-through", "high-knees",
  "couch-stretch", "pigeon-stretch", "hamstring-stretch", "childs-pose", "supine-twist", "deep-breathing",
];
const PHOTOS = [
  "worlds-greatest-stretch", "hip-90-90", "deep-squat-pry", "thoracic-rotation", "cossack-squat", "downdog-cobra",
  "squat-knee-drive", "pushup-rotation", "reverse-lunge-reach", "bear-crawl", "glute-bridge-march",
  "burpee", "mountain-climbers", "skater-jumps", "kick-through",
];

const ASSETS = [
  "./", "index.html", "css/app.css", "js/app.js", "js/plan.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png",
  ...EXERCISES.map((id) => `img/fig/${id}.svg`),
  ...PHOTOS.map((id) => `img/photo/${id}.jpg`),
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Oldal: előbb hálózat (hogy a frissítés megjöjjön), offline esetén a tárolt példány.
// Minden más: előbb a tárolt példány.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => { caches.open(CACHE).then((c) => c.put("index.html", res.clone())); return res; })
        .catch(() => caches.match("index.html"))
    );
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
