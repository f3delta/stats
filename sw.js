// Service worker: lets the site install as an app and open offline.
// Everything is network-first, so new data and site updates show right away;
// the cached copy is only used when the network can't be reached.
const CACHE = "stats-build-40";
const SHELL = ["gloom-report.html", "pax-vault.html", "site-query.html", "heatmap.html", "q-source.html", "settings.html",
  "site.css", "charts.css", "site-config.js", "config.js", "data.js", "site.js", "picker.js",
  "insights.js", "vault.js", "aoquery.js", "qsource.js", "settings.js",
  "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/app-192.png", "icons/app-512.png", "icons/app-maskable-192.png", "icons/app-maskable-512.png", "icons/apple-touch-icon.png", "favicon.ico"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  // Our own files, the Google Sheet data and Google Fonts: try the network, keep a copy for offline
  const ours = url.origin === location.origin;
  const keep = ours || /(^|\.)docs\.google\.com$/.test(url.hostname) || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!keep) return;
  e.respondWith(fetch(req).then(res => {
    if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)) }
    return res;
  }).catch(() => caches.match(req, {ignoreSearch: ours}).then(hit => hit || (req.mode === "navigate" ? caches.match("gloom-report.html") : Response.error()))));
});
