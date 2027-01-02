// Works with no signal (catalog #10): every same-origin GET (the trip page, its CSS and scripts, Leaflet, photo copies,
// the search index view.js stores, the item pages' rest dom.js fetches) goes to the network first and is kept; offline, the last copy answers.
// But for photos the browser's own copy is asked about first (no-cache): the public host says keep a page 10 minutes, and a plan changes faster.
// Nothing is precached and nothing is ever sent: taps still need the network (outbox.js keeps them until then).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r, r.destination === "image" ? {} : { cache: "no-cache" }).then((res) => {
    const copy = res.clone();
    res.ok && caches.open("trip").then((c) => c.put(r, copy));
    return res;
  }, () => caches.match(r, { ignoreSearch: true }).then((m) => m || Response.error())));
});
