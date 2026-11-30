// Retired: the site no longer uses a service worker. Phones that installed an earlier version
// fetch this file on their next visit; it clears the saved copies and removes itself.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k))))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({type: "window"}))
    .then(cs => cs.forEach(c => c.navigate(c.url))));
});
