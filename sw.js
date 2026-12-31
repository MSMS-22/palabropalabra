// Caché sin conexión para todos los pasatiempos: se sirve al instante desde caché
// y se actualiza en segundo plano (stale-while-revalidate).
const CACHE = "pasatiempos-v7";
const SHELL = ["./", "index.html", "shared.css", "shared.js", "palabra/", "sudoku/", "crucigrama/", "2048/", "impostor/", "impostor/words.js", "maraton/", "maraton/questions.js"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(req);
    const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
