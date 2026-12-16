import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { onRequest } from "../functions/api/feedback.js";

const origin = "https://practice.example.org";
const draft = {
  id: crypto.randomUUID(),
  category: "feature",
  message: "Add dictation.",
};

function inbox(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(
    readFileSync(new URL("../scripts/feedback.sql", import.meta.url), "utf8"),
  );
  const FEEDBACK_DB = {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind: (...values) => ({
          async run() {
            const { changes } = stmt.run(...values);
            return { success: true, meta: { changes } };
          },
          async first() {
            return stmt.get(...values) ?? null;
          },
        }),
      };
    },
  };
  return {
    env: { FEEDBACK_DB },
    rows: () => db.prepare("SELECT * FROM feedback").all(),
  };
}

function send(env, data = draft, headers = {}, method = "POST") {
  const request = new Request(origin + "/api/feedback", {
    method,
    headers: { origin, "content-type": "application/json", ...headers },
    body:
      method === "GET"
        ? undefined
        : typeof data === "string"
          ? data
          : JSON.stringify(data),
  });
  if (headers.origin === null) request.headers.delete("origin");
  return onRequest({ request, env });
}

test("guest retries store one trimmed suggestion and expose no inbox", async (t) => {
  const { env, rows } = inbox(t);
  const message = "I'd like 'Übung'); DROP TABLE feedback; --";
  for (let i = 0; i < 2; i++) {
    const response = await send(env, {
      ...draft,
      message: "  " + message + "\n",
    });
    assert.ok(response.ok);
    assert.deepEqual(await response.json(), { received: true });
  }
  const [row] = rows();
  assert.equal(rows().length, 1);
  assert.equal(row.message, message);
  assert.equal(row.category, draft.category);
  assert.equal(row.status, "new");
  const read = await send(env, draft, {}, "GET");
  assert.equal(read.status, 405);
  assert.doesNotMatch(await read.text(), /Übung/);
});

test("sign-in details are excluded from feedback", async (t) => {
  const { env, rows } = inbox(t);
  const headers = {
    cookie: "session=private-cookie",
    authorization: "Bearer private-token",
  };
  const response = await send(
    env,
    { ...draft, category: "improvement" },
    headers,
  );
  assert.ok(response.ok);
  assert.equal(rows().length, 1);
  assert.doesNotMatch(JSON.stringify(rows()), /private-cookie|private-token/);
});

test("rejects foreign, malformed and oversized submissions without writing", async (t) => {
  const { env, rows } = inbox(t);
  for (const [status, data, headers] of [
    [403, draft, { origin: "https://other.example.org" }],
    [403, draft, { origin: null }],
    [415, draft, { "content-type": "text/plain" }],
    [400, "{"],
    [400, { ...draft, message: " \n " }],
    [400, { ...draft, message: "a".repeat(1001) }],
    [400, { ...draft, category: "unknown" }],
    [400, { ...draft, category: "constructor" }],
    [400, { ...draft, id: "learner@example.org" }],
    [400, { ...draft, message: "x\u0000y" }],
    [400, { ...draft, status: "done" }],
    [413, { ...draft, message: "ä".repeat(4097) }],
  ]) {
    assert.equal((await send(env, data, headers)).status, status);
  }
  assert.equal(rows().length, 0);
});

test("a failed save can be retried without exposing database errors", async (t) => {
  const { env, rows } = inbox(t);
  const broken = {
    prepare() {
      throw new Error("private diagnostic");
    },
  };
  for (const unavailable of [{}, { FEEDBACK_DB: broken }]) {
    const response = await send(unavailable);
    assert.equal(response.status, 503);
    assert.doesNotMatch(await response.text(), /private diagnostic|dictation/);
  }
  assert.ok((await send(env)).ok);
  assert.equal(rows().length, 1);
});

test("a burst limits new entries but still acknowledges saved retries", async (t) => {
  const { env, rows } = inbox(t);
  assert.ok((await send(env)).ok);
  for (let i = 1; i < 30; i++) {
    assert.ok((await send(env, { ...draft, id: crypto.randomUUID() })).ok);
  }
  assert.equal(
    (await send(env, { ...draft, id: crypto.randomUUID() })).status,
    429,
  );
  assert.ok((await send(env)).ok);
  assert.equal(rows().length, 30);
});
