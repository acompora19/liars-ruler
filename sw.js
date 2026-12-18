// Liar's Ruler service worker: keeps the whole app on the phone so it opens and measures with no signal.
// Everything is served from the saved copy first, so a new release only shows up when VERSION changes. Bump it on every release
// (and the matching VERSION in index.html).
const VERSION = "lr-v12";
const SHELL = [
  "./", "index.html", "ruler-core.js", "weather-core.js", "manifest.json", "icon-64.png", "icon-180.png", "icon-512.png",
  "fonts/im-fell-english-latin-400-normal.woff2", "fonts/im-fell-english-latin-400-italic.woff2",
  "fonts/work-sans-latin-400-normal.woff2", "fonts/work-sans-latin-600-normal.woff2",
  "fonts/courier-prime-latin-400-normal.woff2", "fonts/courier-prime-latin-700-normal.woff2",
];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
// Only clear out older copies of this app. The other apps on acompora19.github.io share the same storage, so leave theirs alone.
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("lr-") && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || !url.pathname.startsWith(new URL("./", location).pathname)) return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit || fetch(e.request).then((r) => {
    if (r.ok) c.put(e.request, r.clone());
    return r;
  }).catch(() => (e.request.mode === "navigate" ? c.match("index.html", { ignoreVary: true }).then((r) => r || Response.error()) : Response.error())))));
});
// The page asks "is everything saved?" on each open. Anything missing (say another app cleared the shared storage) is fetched again.
self.addEventListener("message", (e) => {
  if (!e.data || e.data.type !== "ensure") return;
  e.waitUntil((async () => {
    const c = await caches.open(VERSION); let missing = 0, fixed = 0;
    for (const u of SHELL) {
      if (await c.match(u, { ignoreSearch: true, ignoreVary: true })) continue;
      missing++;
      try { const r = await fetch(new Request(u, { cache: "reload" })); if (r.ok) { await c.put(u, r); fixed++; } } catch {}
    }
    const port = e.ports && e.ports[0];
    if (port) port.postMessage({ ready: missing === fixed, total: SHELL.length, repaired: fixed });
  })());
});
