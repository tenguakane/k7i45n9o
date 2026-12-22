/* Лисьи Оценки — service worker.
   Страница: сначала сеть, без сети — последняя сохранённая копия.
   Иконки, шрифты и прочие файлы сайта: из кэша, в фоне обновляются.
   Запросы к другим сайтам (облако, TMDB, постеры) не трогаем. */
const CACHE = "lisi-ocenki-v2";
const CORE = ["./", "tmdb-data.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "icon.svg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => caches.open(CACHE))
    .then(c => c.keys().then(L => Promise.all(L.filter(r => r.url.includes("boxoffice.json?")).map(r => c.delete(r)))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === "navigate") {
    const net = fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put("./", copy)); }
      return res;
    });
    e.waitUntil(net.catch(() => {}));
    /* сеть есть, но еле тянет: через 3 секунды открываем сохранённую копию, свежая докачается в фоне */
    const slow = new Promise(r => setTimeout(r, 3000)).then(() => caches.match("./")).then(r => r || net);
    e.respondWith(Promise.race([net, slow]).catch(() => caches.match("./").then(r => r || Response.error())));
    return;
  }

  /* boxoffice.json?d=дата: храним одну последнюю копию, а не по файлу на каждый день */
  if (url.pathname.endsWith("/boxoffice.json")) {
    const key = url.pathname;
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
        return res;
      }).catch(() => caches.match(key).then(r => r || Response.error()))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
