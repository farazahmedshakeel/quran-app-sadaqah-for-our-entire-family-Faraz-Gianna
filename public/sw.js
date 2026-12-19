/* Deen service worker. Offline-first for content, network-first for pages and config. */
const VERSION = "deen-v1.0.13";
const SHELL = `${VERSION}-shell`;
const DATA = `${VERSION}-data`;
const CORE = ["/", "/quran/", "/salah/", "/adhkar/", "/hadith/", "/settings/", "/offline/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL).then((cache) => Promise.allSettled(CORE.map((url) => cache.add(new Request(url, { cache: "reload" }))))).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)))).then(() => self.clients.claim()),
  );
});

function isStaticAsset(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/fonts/");
}

function offlinePage() {
  return new Response("<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Offline | Deen</title><body style=\"margin:0;display:grid;place-items:center;min-height:100vh;font-family:system-ui,sans-serif;background:#f4efe4;color:#15261f;text-align:center;padding:24px\"><main><h1>Deen is offline</h1><p>Connect to the internet once to load this page. Saved Quran, hadith and adhkar text still works.</p><p><a href=\"/\" style=\"color:#1b6b57\">Go to the dashboard</a></p></main></body></html>", { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

function unavailable(message) {
  return new Response(JSON.stringify({ error: message }), { status: 503, headers: { "Content-Type": "application/json; charset=utf-8" } });
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/downloads/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(SHELL).then((cache) => cache.put(request, copy)).catch(() => undefined);
          return response;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match("/quran/")) || (await caches.match("/")) || offlinePage()),
    );
    return;
  }

  if (url.pathname === "/app-config.json" || url.pathname === "/downloads/latest.json") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(DATA).then((cache) => cache.put(request, copy)).catch(() => undefined);
          return response;
        })
        .catch(async () => (await caches.match(request)) || unavailable("This setting is not saved offline yet.")),
    );
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(SHELL).then((cache) => cache.put(request, copy)).catch(() => undefined);
            }
            return response;
          })
          .catch(() => unavailable("This file is not saved offline yet."));
      }),
    );
    return;
  }

  if (url.pathname.startsWith("/data/")) {
    event.respondWith(
      caches.open(DATA).then(async (cache) => {
        const cached = await cache.match(request);
        const network = fetch(request)
          .then((response) => {
            if (response.ok) cache.put(request, response.clone()).catch(() => undefined);
            return response;
          })
          .catch(() => null);
        return cached || (await network) || unavailable("This content is not saved offline yet.");
      }),
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(DATA).then((cache) => cache.put(request, copy)).catch(() => undefined);
        }
        return response;
      })
      .catch(async () => (await caches.match(request)) || offlinePage()),
  );
});
