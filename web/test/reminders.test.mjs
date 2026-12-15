import { readFileSync } from "node:fs";
import { randomUUID, timingSafeEqual } from "node:crypto";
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
async function scheduler() {
  const { buildSync } = await import("esbuild");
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
    REMINDER_SITE_URL: "https://practice.example.org/",
    EMAIL_BATCH_SECRET: randomUUID(),
    EMAIL_JOB_SECRET: randomUUID(),
    PUSH_JOB_SECRET: randomUUID(),
    VAPID_PRIVATE_KEY: randomUUID(),
    VAPID_PUBLIC_KEY: randomUUID(),
    SUPABASE_URL: "https://example.invalid",
    SUPABASE_SECRET_KEYS: JSON.stringify({ default: randomUUID() }),
  };
  let handle;
  const members = [];
  const claims = new Map();
  const calls = [],
    sent = [],
    removed = [];
  const db = {
    rpc: async (name, args) => {
      calls.push([name, args]);
      if (name === "reminder_members") return { data: members };
      assert.equal(name, "claim_reminder");
      return { data: claims.get(args.p_owner) };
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
      return new Response(null, {
        status: url.endsWith("/expired") ? 410 : 201,
      });
    },
  });
  const request = (channel, token) =>
    handle(
      new Request("https://example.invalid", {
        method: "POST",
        headers: { "x-reminder-channel": channel, "x-reminder-token": token },
        body: JSON.stringify({ to: "other@example.invalid" }),
      }),
    );
  return { request, env, calls, sent, removed, members, claims };
}

function claim(level = "A1") {
  return {
    level,
    done: [],
    resume: {},
    expires: Date.now() + 60000,
    preference: randomUUID(),
  };
}

test("scheduler rejects missing, crossed and legacy secrets before reading accounts", async () => {
  const { request, env, calls } = await scheduler();
  assert.equal((await request("email", "")).status, 401);
  assert.equal((await request("email", env.EMAIL_JOB_SECRET)).status, 401);
  assert.equal((await request("push", env.EMAIL_BATCH_SECRET)).status, 401);
  assert.equal((await request("email", env.PUSH_JOB_SECRET)).status, 401);
  assert.equal(calls.length, 0);
  assert.equal((await request("email", env.EMAIL_BATCH_SECRET)).status, 204);
  assert.equal(calls[0][0], "reminder_members");
  assert.equal(calls[0][1].p_channel, "email");
});

test("email routes only due lessons to each confirmed address, one message per person", async () => {
  const { request, env, members, claims, sent } = await scheduler();
  for (const name of ["first", "second", "early", "expired"]) {
    members.push({ user_id: randomUUID(), email: name + "@example.invalid" });
  }
  claims.set(members[0].user_id, claim());
  claims.set(members[1].user_id, claim("B1"));
  claims.set(members[3].user_id, { ...claim(), expires: 0 });
  const result = await request("email", env.EMAIL_BATCH_SECRET);
  assert.equal(result.headers.get("cache-control"), "no-store");
  const batch = await result.json();
  assert.equal(batch.failed, false);
  assert.equal(batch.messages.length, 2);
  for (const [index, lesson] of ["A1-0", "B1-0"].entries()) {
    const { user_id, email } = members[index];
    assert.deepEqual(batch.messages[index], {
      to: email,
      title: titles[lesson],
      settings: "https://practice.example.org/?settings=reminders",
      url: "https://practice.example.org/?lesson=" + lesson,
      expires: claims.get(user_id).expires,
    });
  }
  assert.equal(sent.length, 0);

  // Exercise the actual delivery example against a stub mail service.
  const guide = readFileSync(
    new URL("../../docs/reminders.md", import.meta.url),
    "utf8",
  );
  const script = guide.split("```js\n")[1].split("```")[0];
  const mail = [];
  runInNewContext(script + "\ncheckHallofox()", {
    PropertiesService: {
      getScriptProperties: () => ({
        getProperties: () => ({
          ENDPOINT: "https://example.invalid",
          EMAIL_BATCH_SECRET: env.EMAIL_BATCH_SECRET,
          OWNER_EMAIL: "legacy@example.invalid",
        }),
      }),
    },
    UrlFetchApp: {
      fetch: (_, options) => {
        assert.equal(
          options.headers["x-reminder-token"],
          env.EMAIL_BATCH_SECRET,
        );
        return {
          getResponseCode: () => 200,
          getContentText: () => JSON.stringify(batch),
        };
      },
    },
    MailApp: {
      getRemainingDailyQuota: () => 10,
      sendEmail: (...args) => mail.push(args),
    },
  });
  assert.equal(mail.length, 2);
  for (const [index, note] of batch.messages.entries()) {
    assert.equal(mail[index][0], note.to);
    assert.ok(mail[index][2].includes(note.url));
    assert.ok(!mail[index][2].includes(batch.messages[1 - index].url));
  }
});

test("a missing or multiple email address cannot redirect or suppress other claims", async () => {
  const { request, env, members, claims, calls } = await scheduler();
  for (const email of [
    null,
    "a@example.invalid,b@example.invalid",
    "one@example.invalid",
  ]) {
    const user_id = randomUUID();
    members.push({ user_id, email });
    claims.set(user_id, claim());
  }
  const batch = await (await request("email", env.EMAIL_BATCH_SECRET)).json();
  assert.equal(batch.failed, true);
  assert.equal(batch.messages.length, 1);
  assert.equal(batch.messages[0].to, members[2].email);
  assert.equal(calls.length, 2);
  assert.equal(calls[1][1].p_owner, members[2].user_id);
});

test("a broken push endpoint does not stop other phones or delete their schedules", async () => {
  const { request, env, members, claims, calls, sent, removed } =
    await scheduler();
  for (const [endpoint, level] of [
    ["https://fcm.googleapis.com/expired", "A1"],
    ["https://example.invalid/", "C1"],
    ["https://fcm.googleapis.com/active", "B2"],
  ]) {
    const user_id = randomUUID();
    members.push({ user_id, email: null });
    claims.set(user_id, { ...claim(level), subscription: { endpoint } });
  }
  assert.equal((await request("push", env.PUSH_JOB_SECRET)).status, 502);
  assert.equal(calls[0][1].p_channel, "push");
  assert.equal(sent.length, 2);
  assert.equal(sent[0][1].redirect, "error");
  assert.equal(JSON.parse(sent[0][1].body).lesson, "A1-0");
  assert.equal(JSON.parse(sent[1][1].body).lesson, "B2-0");
  const expired = members[0].user_id;
  assert.deepEqual(removed, [
    ["user_id", expired],
    ["preference_id", claims.get(expired).preference],
    ["channel", "push"],
  ]);
});
