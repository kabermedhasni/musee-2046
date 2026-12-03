// Musée 2046 service worker, registered in production builds only (see src/components/Offline.tsx).
// The visit (pages, scripts, fonts, 3D) works with no network; Lune and the visitors' sky fall back on their own.
const CACHE = "musee-2046-v1";
const PAGES = ["/", "/en"];

// Cache every hashed Next.js asset a page refers to, so a cached page always restarts with its own chunks.
async function precacheAssetsFrom(cache, html) {
  const assets = [...new Set([...html.matchAll(/(?:src|href)=["']([^"']*\/_next\/static\/[^"']+)["']/g)].map((m) => new URL(m[1], self.location.origin).href))];
  await Promise.all(
    assets.map(async (asset) => {
      if (await cache.match(asset)) return;
      try {
        const res = await fetch(asset);
        if (res.ok) await cache.put(asset, res);
      } catch {
        /* Retried on the next refresh or on first use. */
      }
    }),
  );
}

async function refreshPage(cache, path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (res.ok) {
    await precacheAssetsFrom(cache, await res.clone().text()); // chunks first, then swap the HTML
    await cache.put(path, res.clone());
  }
  return res;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(PAGES.map((p) => refreshPage(cache, p).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("musee-2046-") && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

// On the first visit the page loads its scripts (the 3D engine is a lazy chunk) before this worker controls it,
// so the page sends the list of what it loaded and the worker keeps a copy. Same-origin only.
self.addEventListener("message", (event) => {
  const urls = event.data?.cache;
  if (!Array.isArray(urls)) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        urls
          .filter((u) => typeof u === "string" && new URL(u, self.location.origin).origin === self.location.origin)
          .map(async (u) => {
            if (await cache.match(u)) return;
            try {
              const res = await fetch(u);
              if (res.status === 200) await cache.put(u, res);
            } catch {
              /* Kept on first use instead. */
            }
          }),
      );
    })(),
  );
});

const isAsset = (path) => path.startsWith("/_next/static/") || path.startsWith("/voice/") || /\.(svg|png|ico|woff2?)$/.test(path);

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  // Pages: the cached copy at once, refreshed in the background.
  if (req.mode === "navigate") {
    const path = url.pathname.startsWith("/en") ? "/en" : "/";
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const cached = await cache.match(path);
        const fresh = refreshPage(cache, path);
        if (cached) {
          event.waitUntil(fresh.catch(() => undefined));
          return cached;
        }
        try {
          return await fresh;
        } catch {
          const fr = path === "/";
          return new Response(
            fr
              ? "Musée 2046 n'est pas encore disponible hors ligne. Ouvrez-le une fois avec du réseau pour le garder sur cet appareil."
              : "Musée 2046 is not available offline yet. Open it once while online to keep it on this device.",
            { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } },
          );
        }
      })(),
    );
    return;
  }

  // Hashed scripts, fonts, icons and narrator recordings: cache first, kept on first use.
  if (isAsset(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const cached = await cache.match(req);
        if (cached) return cached;
        // <audio> asks for byte ranges: fetch the whole file so a full 200 can be cached (a 206 cannot).
        const res = await fetch(req.headers.has("range") ? url.href : req);
        if (res.status === 200) await cache.put(url.href, res.clone()).catch(() => undefined);
        return res;
      })(),
    );
  }
});
