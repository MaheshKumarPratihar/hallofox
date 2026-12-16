import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const script = readFileSync(
  new URL("../scripts/sw.js", import.meta.url),
  "utf8",
);
const origin = "https://practice.example.org";
const voice = "/assets/voices/berlin/fina.mp3";
const bytes = Uint8Array.of(0, 1, 2, 128, 254, 255);

// Exercise the actual fetch handler with a fresh cached response per request.
function serve(range, path = voice, headers = {}, body = bytes) {
  const handlers = {};
  runInNewContext(script, {
    URL,
    Headers,
    Response,
    version: "test",
    files: [voice, "/assets/other.mp3", "/assets/voices/notes.txt"],
    importScripts() {},
    self: {
      location: { origin },
      addEventListener(name, callback) {
        handlers[name] = callback;
      },
    },
    caches: {
      async open() {
        return {
          match() {
            if (body === null) return undefined;
            return new Response(body, {
              headers: {
                "Content-Type": "audio/mpeg",
                "Content-Length": String(body.length),
                ETag: '"v1"',
              },
            });
          },
        };
      },
    },
    fetch(request) {
      return new Response(request.headers.get("Range"), { status: 206 });
    },
  });
  const request = new Request(new URL(path, origin), { headers });
  if (range) request.headers.set("Range", range);
  let result;
  handlers.fetch({ request, respondWith: (response) => (result = response) });
  return result;
}

test("cached story audio supports the initial probe, seeking and suffix reads", async () => {
  for (const [range, start, end] of [
    ["bytes=0-1", 0, 1],
    ["bytes=2-4", 2, 4],
    ["bytes=5-", 5, 5],
    ["Bytes=0-", 0, 5],
    ["bytes=2-900", 2, 5],
    ["bytes=-2", 4, 5],
    ["bytes=-50", 0, 5],
  ]) {
    const response = await serve(range);
    assert.equal(response.status, 206, range);
    assert.equal(response.headers.get("Content-Type"), "audio/mpeg");
    assert.equal(response.headers.get("Accept-Ranges"), "bytes");
    assert.equal(
      response.headers.get("Content-Range"),
      `bytes ${start}-${end}/6`,
    );
    assert.equal(
      response.headers.get("Content-Length"),
      String(end - start + 1),
    );
    assert.deepEqual(
      new Uint8Array(await response.arrayBuffer()),
      bytes.slice(start, end + 1),
    );
  }
});

test("unsatisfiable byte ranges return 416 with the full size", async () => {
  for (const range of ["bytes=6-", "bytes=-0", "bytes=4-1"]) {
    const response = await serve(range);
    assert.equal(response.status, 416);
    assert.equal(response.headers.get("Content-Range"), "bytes */6");
    assert.equal((await response.arrayBuffer()).byteLength, 0);
  }
  const empty = await serve("bytes=0-", voice, {}, new Uint8Array());
  assert.equal(empty.headers.get("Content-Range"), "bytes */0");
});

test("full reads, malformed requests and unsupported ranges keep the whole response", async () => {
  for (const range of [
    null,
    "bytes=-",
    "bytes=abc",
    "items=0-1",
    "bytes=0-1,4-5",
  ]) {
    const response = await serve(range);
    assert.equal(response.status, 200);
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes);
  }
  assert.equal(
    (await serve("bytes=0-1", voice, { "If-Range": '"old"' })).status,
    200,
  );
  assert.equal(
    (await serve("bytes=0-1", voice, { "If-Range": '"v1"' })).status,
    206,
  );
});

test("unrelated files, network fallback and the private request bypass stay intact", async () => {
  for (const path of ["/assets/other.mp3", "/assets/voices/notes.txt"]) {
    assert.equal((await serve("bytes=0-1", path)).status, 200);
  }
  const miss = await serve("bytes=3-", voice, {}, null);
  assert.equal(await miss.text(), "bytes=3-");
  assert.equal(serve("bytes=0-1", voice, { Authorization: "test" }), undefined);
  assert.equal(serve("bytes=0-1", "/assets/voices/missing.mp3"), undefined);
  assert.equal(
    serve("bytes=0-1", "https://remote.example.org" + voice),
    undefined,
  );
});
