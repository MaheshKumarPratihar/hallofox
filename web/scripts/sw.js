// The release script prepends the exact list of public static files and a content hash.
importScripts("/push.js");

const prefix = "hallofox-shell-";
const shell = prefix + version;
const paths = new Set(files);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(shell);
      // addAll commits atomically. An incomplete update leaves the last worker active.
      await cache.addAll(
        files.map(
          (path) => new Request(path, { cache: "reload", credentials: "omit" }),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const prior = (await caches.keys()).filter(
        (key) => key.startsWith(prefix) && key !== shell,
      );
      await Promise.all(prior.map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("Authorization")) return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname === "/index.html" ? "/" : url.pathname;
  if (!paths.has(path)) return;
  // A reminder may open /?lesson=A1-0. Always read the plain public shell,
  // never store the request, its query, cookies, or any dynamic response.
  if (path === "/" && request.mode !== "navigate") return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(shell);
      return (await cache.match(path, { ignoreVary: true })) ?? fetch(request);
    })(),
  );
});
