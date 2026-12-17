import assert from "node:assert/strict";
import test from "node:test";
import { onRequest } from "../functions/api/admin.js";
import { inbox } from "./inbox.mjs";

const origin = "https://study.example.org";
const owner = "owner@example.org";
const helper = "helper@example.org";
const list = { action: "list", status: "all", offset: 0 };
const access = { action: "access" };
const grant = { action: "grant", email: "  Helper@Example.org " };
const update = {
  action: "status",
  id: "example",
  previous: "new",
  status: "planned",
};

function setup(t) {
  const { db, env } = inbox(t);
  db.prepare("INSERT INTO feedback_admins(email,role) VALUES (?, 'owner')").run(
    owner,
  );
  db.exec(
    "INSERT INTO feedback(id,category,message) VALUES ('example','problem','Private note')",
  );
  const users = {};
  for (const name of ["owner", "helper", "learner", "replacement"]) {
    const email = name === "replacement" ? helper : name + "@example.org";
    users[name] = {
      id: name,
      email,
      email_confirmed_at: "2026-01-01",
      identities: [
        { provider: "google", identity_data: { email, email_verified: true } },
      ],
    };
  }
  env.NEXT_PUBLIC_SUPABASE_URL = "https://auth.example.org";
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-key";
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(String(url), "https://auth.example.org/auth/v1/user");
    assert.equal(options.headers.apikey, "test-key");
    // The deployed Pages compatibility date rejects redirect: "error".
    if (options.redirect === "error")
      throw new TypeError("Invalid redirect value");
    assert.equal(options.redirect, "manual");
    if (options.headers.authorization === "Bearer redirected")
      return Response.redirect("https://elsewhere.example.org/", 307);
    const user = users[options.headers.authorization.split(" ")[1]];
    return user ? Response.json(user) : new Response(null, { status: 401 });
  });
  async function send(token, data, expected = 200, from = origin) {
    const request = new Request(origin + "/api/admin", {
      method: "POST",
      headers: {
        origin: from,
        "Content-Type": "application/json",
        ...(token ? { authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify(data),
    });
    const response = await onRequest({ request, env });
    assert.match(response.headers.get("Cache-Control"), /no-store/);
    const result = await response.json();
    assert.equal(response.status, expected, data.action + " by " + token);
    if (expected !== 200) assert.deepEqual(result, {});
    return result;
  }
  return { send, users, db };
}

test("Pages accepts the Auth request and never follows a redirect with credentials", async (t) => {
  const { send, db } = setup(t);
  await send("redirected", access, 503);
  assert.equal(
    db.prepare("SELECT user_id FROM feedback_admins").get().user_id,
    null,
  );
  assert.deepEqual(await send("owner", access), { role: "owner" });
});

test("the server verifies Google identity and ignores client roles and profile metadata", async (t) => {
  const { send, users } = setup(t);
  await send(null, list, 401);
  await send("expired", list, 401);
  await send("owner", list, 403, "https://other.example.org");
  users.learner.user_metadata = { email: owner, role: "owner" };
  assert.deepEqual(await send("learner", access), { role: null });
  await send("learner", { ...list, email: owner, role: "owner" }, 403);
  await send("learner", grant, 403);
  await send("learner", update, 403);
  users.learner.email = owner;
  await send("learner", list, 401);
  users.owner.identities[0].identity_data.email_verified = false;
  await send("owner", list, 401);
  users.owner.identities[0].identity_data.email_verified = true;
  users.owner.identities[0].provider = "email";
  await send("owner", list, 401);
});

test("only owner delegates, grants bind to a single account and revocation takes effect on the next request", async (t) => {
  const { send, db } = setup(t);
  assert.deepEqual(await send("owner", access), { role: "owner" });
  await send("owner", { ...grant, role: "owner" });
  await send("owner", grant);
  const members = { action: "members" };
  assert.deepEqual((await send("owner", members)).members, [
    { email: helper, active: 0 },
  ]);
  assert.deepEqual(await send("helper", access), { role: "admin" });
  assert.equal((await send("owner", members)).members[0].active, 1);
  assert.equal((await send("helper", list)).items[0].message, "Private note");
  await send("replacement", list, 403);
  for (const data of [members, grant, { action: "revoke", email: owner }])
    await send("helper", data, 403);
  await send("owner", { action: "revoke", email: owner }, 400);
  await send("owner", { action: "grant", email: "invalid" }, 400);
  await send("helper", update);
  await send("owner", { ...update, status: "done" }, 409);
  await send("owner", { ...update, status: "invalid" }, 400);
  assert.equal((await send("owner", list)).items[0].status, "planned");
  await send("owner", { action: "revoke", email: helper });
  await send("helper", list, 403);
  await send("helper", { ...update, previous: "planned", status: "done" }, 403);
  assert.deepEqual((await send("owner", members)).members, []);
  assert.throws(() =>
    db.exec(
      "INSERT INTO feedback_admins(email,role) VALUES ('other@example.org','owner')",
    ),
  );
});

test("owner and delegated admins can delete only the confirmed feedback", async (t) => {
  const { send, db } = setup(t);
  db.exec(
    "INSERT INTO feedback(id,category,message) VALUES ('second','other','Keep this')",
  );
  const { items } = await send("owner", list);
  const removal = (item) => ({
    action: "delete",
    id: item.id,
    previous: item.status,
    created_at: item.created_at,
  });
  const first = removal(items[0]);
  await send("owner", grant);
  assert.deepEqual(await send("helper", first), { saved: true });
  await send("helper", first, 409);
  assert.deepEqual((await send("owner", list)).items, items.slice(1));
  assert.deepEqual(await send("owner", removal(items[1])), { saved: true });
  assert.deepEqual((await send("owner", list)).items, []);
});

test("deletion rejects missing permissions, invalid data and stale confirmations", async (t) => {
  const { send } = setup(t);
  const { id, created_at } = (await send("owner", list)).items[0];
  const remove = { action: "delete", id, previous: "new", created_at };
  await send(null, remove, 401);
  await send("expired", remove, 401);
  await send("learner", { ...remove, role: "owner" }, 403);
  await send("owner", remove, 403, "https://other.example.org");
  await send("owner", grant);
  await send("helper", list);
  await send("owner", { action: "revoke", email: helper });
  await send("helper", remove, 403);
  for (const invalid of [
    { id: null },
    { id: "" },
    { previous: "unknown" },
    { created_at: undefined },
  ])
    await send("owner", { ...remove, ...invalid }, 400);
  await send("owner", { ...remove, created_at: "2020-01-01 00:00:00" }, 409);
  await send("owner", update);
  await send("owner", remove, 409);
  assert.equal((await send("owner", list)).items[0].status, "planned");
});

test("feedback pages have stable ordering, server-side filters and bounded reads", async (t) => {
  const { send, db } = setup(t);
  for (let i = 0; i < 20; i++)
    db.prepare(
      "INSERT INTO feedback(id,category,message,status) VALUES (?, 'other','Hello','done')",
    ).run(String(i));
  const first = await send("owner", list);
  const last = await send("owner", { ...list, offset: 20 });
  assert.ok(first.more && !last.more);
  assert.equal(
    new Set([...first.items, ...last.items].map((x) => x.id)).size,
    21,
  );
  assert.equal(
    (await send("owner", { ...list, status: "new" })).items.length,
    1,
  );
  await send("owner", { ...list, status: "invalid" }, 400);
  await send("owner", { ...list, offset: -1 }, 400);
  db.exec("DROP TABLE feedback_admins");
  await send("owner", list, 503);
});
