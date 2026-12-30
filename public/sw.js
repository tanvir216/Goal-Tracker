const CACHE = "goal-tracker-v23";
const SHELL_PATHS = new Set(["/", "/login", "/signup", "/dashboard", "/student", "/academic", "/settings", "/report"]);
const PRECACHE = [
  "/",
  "/login",
  "/signup",
  "/dashboard",
  "/student",
  "/academic",
  "/offline.html",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(url)))).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    // Cache-first shell: page সঙ্গে সঙ্গে খোলে, নতুন version পেছনে cache হয়।
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = SHELL_PATHS.has(url.pathname) ? await cache.match(request) : null;
      const network = fetch(request).then((response) => {
        if (response && response.status === 200 && SHELL_PATHS.has(url.pathname)) {
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      }).catch(async () => cached || cache.match("/offline.html"));
      return cached || network;
    })());
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest" ||
    /\.(?:png|jpg|jpeg|svg|webp|ico|woff2?|css|js)$/.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request).then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        }).catch(() => cached);
        return cached || network;
      })
    );
  }
});
