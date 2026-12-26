/* PixelForge Studio offline cache (relative paths, works under any subfolder) */
const CACHE = "pixelforge-studio-v4";
const ASSETS = ["./", "./index.html", "./styles.css", "./app.js", "./js/gif.js", "./js/palettes.js", "./js/templates.js", "./manifest.json", "./icon.svg", "./js/expand-content.js", "./expand.js", "./expand.css", './invite/invite.js', './invite/invite.css', './invite/qr.js'];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("pixelforge-studio-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match("./index.html")))
  );
});
