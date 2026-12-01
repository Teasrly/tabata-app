// Offline működés: az app minden fájlját eltároljuk a telefonon.
//
// KIADÁSKOR a V verziót emeld, és ugyanerre írd át a ?v= értéket ezeken a helyeken is:
//   index.html (fonts.css, app.css, app.js), js/app.js (plan.js import és APP_VERSION).
// A verziózott cím azért kell, mert a régi service worker a saját tárából szolgálná ki a
// változatlan nevű fájlokat, és az új oldal a régi kóddal futna (v1 -> v2 frissítésnél ez el is romlott).
const V = "2.0.1";
const CACHE = `tabata-${V}`;

const EXERCISES = [
  "jumping-jack", "arm-circles", "hip-circles", "squat-to-reach", "inchworm",
  "worlds-greatest-stretch", "hip-90-90", "deep-squat-pry", "thoracic-rotation", "cossack-squat", "downdog-cobra",
  "squat-knee-drive", "pushup-rotation", "reverse-lunge-reach", "bear-crawl", "glute-bridge-march",
  "burpee", "mountain-climbers", "skater-jumps", "kick-through", "high-knees",
  "couch-stretch", "pigeon-stretch", "hamstring-stretch", "childs-pose", "supine-twist", "deep-breathing",
];
const FONTS = [
  "barlow-400-latin", "barlow-400-latin-ext", "barlow-600-latin", "barlow-600-latin-ext",
  "barlow-condensed-600-latin", "barlow-condensed-600-latin-ext",
];

const ASSETS = [
  "./", "index.html", `css/app.css?v=${V}`, `js/app.js?v=${V}`, `js/plan.js?v=${V}`, "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png",
  `fonts/fonts.css?v=${V}`, ...FONTS.map((f) => `fonts/${f}.woff2`),
  ...EXERCISES.map((id) => `img/photo/${id}.webp`),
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
