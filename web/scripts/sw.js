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

// Native audio players probe and seek with byte ranges. The cache always
// holds the complete clip, so a seek also works with the network disabled.
async function voiceResponse(request, cached) {
  const range = request.headers.get("Range");
  if (!range || cached.status !== 200) return cached;
  const validator = request.headers.get("If-Range");
  if (validator) {
    const field = validator.startsWith('"') ? "ETag" : "Last-Modified";
    if (validator !== cached.headers.get(field)) return cached;
  }

  // Ignore malformed, multipart and non-byte ranges.
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (!match || (!match[1] && !match[2])) return cached;
  const [, first, last] = match;
  const clip = await cached.blob();
  const size = clip.size;
  const start = first ? Number(first) : Math.max(0, size - Number(last));
  const end = first && last ? Math.min(Number(last), size - 1) : size - 1;
  if (start > end) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${size}` },
    });
  }

  const headers = new Headers(cached.headers);
  headers.delete("Content-Encoding");
  headers.delete("Transfer-Encoding");
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(clip.slice(start, end + 1), { status: 206, headers });
}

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
      const cached = await cache.match(path, { ignoreVary: true });
      if (!cached) return fetch(request);
      if (path.startsWith("/assets/voices/") && path.endsWith(".mp3"))
        return voiceResponse(request, cached);
      return cached;
    })(),
  );
});
