import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import assert from "node:assert/strict";
import { course } from "../app/course.ts";
import {
  allowedEndpoint,
  chooseLesson,
} from "../../supabase/functions/reminders/policy.ts";

const titles = JSON.parse(
  readFileSync(
    new URL("../../supabase/functions/reminders/titles.json", import.meta.url),
    "utf8",
  ),
);

test("reminders use stable titles and link to an unfinished, next or review lesson", () => {
  const expected = Object.fromEntries(
    Object.entries(course).flatMap(([level, lessons]) =>
      lessons.map(([title], i) => [level + "-" + i, title]),
    ),
  );
  assert.deepEqual(titles, expected);
  const state = { level: "A2", done: ["A2-0"], resume: {} };
  assert.equal(chooseLesson(state, titles), "A2-1");
  state.resume = { "A1-0": {}, "C1-1": {} };
  assert.equal(chooseLesson(state, titles), "A1-0");
  assert.equal(chooseLesson({ ...state, lastLesson: "C1-1" }, titles), "C1-1");
  assert.equal(
    chooseLesson({ ...state, lastLesson: "unknown" }, titles),
    "A1-0",
  );
  assert.equal(
    chooseLesson({ ...state, done: Object.keys(titles), resume: {} }, titles),
    "A2-0",
  );
});

test("only supported HTTPS Web Push destinations are eligible", () => {
  for (const host of [
    "fcm.googleapis.com",
    "updates.push.services.mozilla.com",
    "web.push.apple.com",
  ])
    assert.equal(allowedEndpoint("https://" + host + "/subscription"), true);
  for (const url of [
    "https://example.com",
    "http://fcm.googleapis.com",
    "invalid",
    "https://fcm.googleapis.com:4443/",
    "https://web.push.apple.com.example.org",
    "https://username@fcm.googleapis.com",
  ])
    assert.equal(allowedEndpoint(url), false);
});

test("the service worker drops stale alerts and opens only a same-origin lesson link", async () => {
  const listeners = {};
  const shown = [],
    opened = [];
  const self = {
    registration: {
      scope: "https://practice.example.org/",
      showNotification: (...args) => shown.push(args),
    },
    addEventListener: (name, fn) => {
      listeners[name] = fn;
    },
    clients: { openWindow: (url) => opened.push(url) },
  };
  runInNewContext(
    readFileSync(new URL("../public/push.js", import.meta.url), "utf8"),
    { self, URL },
  );
  const push = (payload) =>
    listeners.push({ data: { json: () => payload }, waitUntil: () => {} });
  push({ expires: 0, lesson: "A2-0" });
  assert.equal(shown.length, 0);
  push({
    expires: Date.now() + 60000,
    lesson: "A2-0",
    url: "https://other.invalid",
  });
  assert.equal(shown.length, 1);
  listeners.notificationclick({
    notification: { ...shown[0][1], close: () => {} },
    waitUntil: () => {},
  });
  assert.deepEqual(opened, ["https://practice.example.org/?lesson=A2-0"]);
});

// Exercise the deployed entry point with only local test doubles for the database
// and push service. No network, Deno installation, Google or Supabase account.
test("scheduler checks a private token for each channel before it can claim a day", async () => {
  const { buildSync } = await import("esbuild");
  const { randomUUID, timingSafeEqual } = await import("node:crypto");
  const { fileURLToPath } = await import("node:url");
  const script = buildSync({
    entryPoints: [
      fileURLToPath(
        new URL("../../supabase/functions/reminders/index.ts", import.meta.url),
      ),
    ],
    bundle: true,
    platform: "node",
    format: "cjs",
    external: ["npm:*"],
    write: false,
  }).outputFiles[0].text;
  const env = {
    REMINDER_OWNER_ID: randomUUID(),
    REMINDER_SITE_URL: "https://practice.example.org/",
    EMAIL_JOB_SECRET: randomUUID(),
    PUSH_JOB_SECRET: randomUUID(),
    VAPID_PRIVATE_KEY: randomUUID(),
    VAPID_PUBLIC_KEY: randomUUID(),
    SUPABASE_URL: "https://example.invalid",
    SUPABASE_SECRET_KEYS: JSON.stringify({ default: randomUUID() }),
  };
  let handle, claim;
  const calls = [],
    sent = [],
    removed = [];
  const db = {
    rpc: async (name, args) => {
      calls.push([name, args]);
      return { data: claim };
    },
    from: () => ({
      delete: () => ({
        eq(column, value) {
          removed.push([column, value]);
          return this;
        },
      }),
    }),
  };
  const require = (dependency) => {
    if (dependency === "node:crypto") return { timingSafeEqual };
    if (dependency.startsWith("npm:@supabase/"))
      return { createClient: () => db };
    if (dependency.startsWith("npm:web-push"))
      return { generateRequestDetails: (_, payload) => ({ body: payload }) };
    throw new Error(dependency);
  };
  runInNewContext(script, {
    URL,
    Response,
    TextEncoder,
    AbortSignal,
    require,
    Deno: {
      env: { get: (key) => env[key] },
      serve: (fn) => {
        handle = fn;
      },
    },
    fetch: async (url, options) => {
      sent.push([url, options]);
      return new Response(null, { status: 410 });
    },
  });
  const request = (channel, token) =>
    handle(
      new Request("https://example.invalid", {
        method: "POST",
        headers: { "x-reminder-channel": channel, "x-reminder-token": token },
      }),
    );
  assert.equal((await request("email", "")).status, 401);
  assert.equal((await request("push", env.EMAIL_JOB_SECRET)).status, 401);
  assert.equal((await request("email", env.PUSH_JOB_SECRET)).status, 401);
  assert.equal(calls.length, 0);
  assert.equal((await request("email", env.EMAIL_JOB_SECRET)).status, 204);
  assert.equal(calls[0][1].p_owner, env.REMINDER_OWNER_ID);

  claim = {
    level: "A1",
    done: [],
    resume: {},
    expires: Date.now() + 60000,
    preference: randomUUID(),
  };
  const email = await (await request("email", env.EMAIL_JOB_SECRET)).json();
  assert.equal(email.title, titles["A1-0"]);
  assert.equal(
    email.settings,
    "https://practice.example.org/?settings=reminders",
  );
  assert.equal(email.url, "https://practice.example.org/?lesson=A1-0");
  assert.equal(email.user_id, undefined);
  assert.equal(sent.length, 0);

  claim.subscription = { endpoint: "https://fcm.googleapis.com/synthetic" };
  assert.equal((await request("push", env.PUSH_JOB_SECRET)).status, 204);
  assert.equal(sent.length, 1);
  assert.equal(sent[0][1].redirect, "error");
  assert.deepEqual(removed, [
    ["user_id", env.REMINDER_OWNER_ID],
    ["preference_id", claim.preference],
    ["channel", "push"],
  ]);
});
