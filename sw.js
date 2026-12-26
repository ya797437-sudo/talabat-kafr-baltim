const CACHE_NAME = "talabat-kfs-baltim-v1";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./config.js",
  "./data.js",
  "./cloud.js",
  "./app.js",
  "./manifest.json",
  "./privacy.html",
  "./terms.html",
  "./assets/hero.jpg",
  "./assets/grills.jpg",
  "./assets/fried.jpg",
  "./assets/shawarma.jpg",
  "./assets/fries.jpg",
  "./assets/oriental.jpg",
  "./assets/grocery.jpg",
  "./assets/desserts.jpg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Skip live Supabase API requests from cache
  if (url.hostname.includes("supabase.co")) return;
  event.respondWith(
    caches.match(req).then((cached) =>
      cached ||
      fetch(req)
        .then((res) => {
          if (res.ok && url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match("./index.html"))
    )
  );
});
