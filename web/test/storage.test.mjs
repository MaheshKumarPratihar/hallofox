import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import {
  freshUser,
  validName,
  loadUser,
  saveUser,
  encodeBackup,
  decodeBackup,
  getRevision,
  setRevision,
} from "../app/storage.ts";

const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const install = (storage) =>
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage,
  });

let data;
beforeEach(() => {
  data = new Map();
  install({
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  });
});
afterEach(() => {
  if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor);
  else delete globalThis.localStorage;
});

function example() {
  return {
    ...freshUser(),
    name: "Zoë",
    level: "C2",
    xp: { "2024-2-29": 20, "2024-3-1": 10 },
    done: ["A1-0", "B2-5", "C2-11"],
    saved: ["w0", "w9", "A1-0-0", "C2-11-2"],
    resume: { "C1-6": { pos: 6, errors: 2 } },
    review: ["B1-10-1"],
    lastLesson: "C1-6",
  };
}

test("a portable export restores progress in a clean browser without adding XP twice", () => {
  const user = example();
  assert.equal(saveUser(user, "account-a"), true);
  setRevision("account-a", 7);
  const backup = encodeBackup(loadUser("account-a").user);
  const info = JSON.parse(backup);
  assert.ok(info.courseVersion);
  assert.ok(Date.parse(info.exportedAt));
  assert.deepEqual(info.counts, {
    done: 3,
    saved: 4,
    resume: 1,
    review: 1,
    activeDays: 2,
  });
  info.user.done.pop();
  assert.throws(() => decodeBackup(JSON.stringify(info)));
  assert.equal(backup.includes("account-a"), false);
  assert.equal(backup.includes("revision"), false);
  data.clear();
  assert.deepEqual(loadUser(), { user: freshUser() });
  for (let i = 0; i < 2; i++) {
    assert.equal(saveUser(decodeBackup(backup)), true);
    assert.deepEqual(loadUser(), { user });
  }
});

test("v1 guest progress migrates with stable lesson IDs, leaving the old copy untouched", () => {
  const old = {
    ...freshUser(),
    done: ["A1-5"],
    saved: ["A1-5-2", "w4"],
    xp: { "2024-1-2": 10 },
    resume: { "B2-3": { pos: 4, errors: 1 } },
  };
  delete old.review;
  const raw = JSON.stringify(old);
  data.set("hallofox-v1", raw);
  assert.deepEqual(loadUser().user, { ...old, review: [] });
  assert.equal(saveUser({ ...loadUser().user, name: "Mia" }), true);
  assert.equal(loadUser().user.name, "Mia");
  assert.equal(data.get("hallofox-v1"), raw);
});

test("two accounts and a guest never inherit one another's progress or revisions", () => {
  data.set("hallofox-v1", JSON.stringify(example()));
  for (const id of ["first", "second"]) {
    assert.deepEqual(loadUser(id), { user: freshUser() });
    assert.equal(getRevision(id), 0);
    assert.equal(saveUser({ ...example(), name: id }, id), true);
  }
  setRevision("first", 2);
  setRevision("second", 9);
  assert.equal(getRevision("first"), 2);
  assert.equal(getRevision("second"), 9);
  assert.equal(loadUser("first").user.name, "first");
  assert.equal(loadUser("second").user.name, "second");
  assert.equal(loadUser().user.name, "Zoë");
  assert.equal(saveUser(freshUser(), ""), false);
  assert.deepEqual(loadUser("").user, freshUser());
  assert.equal(loadUser().user.name, "Zoë");
  assert.throws(() => setRevision("second", -1));
  assert.equal(getRevision("second"), 9);
});

test("invalid backups and invalid direct saves leave existing progress intact", () => {
  const user = example();
  assert.equal(saveUser(user), true);
  const before = [...data];
  for (const bad of [
    "{",
    "null",
    "[]",
    "{}",
    JSON.stringify({ format: "hallofox-progress", version: 88, user }),
    JSON.stringify({
      format: "hallofox-progress",
      version: 2,
      user,
      script: "alert()",
    }),
    " ".repeat(2 * 1024 * 1024 + 1) + JSON.stringify(user),
  ])
    assert.throws(() => decodeBackup(bad));
  for (const invalid of [
    { level: "C3" },
    { level: ["A1"] },
    { goal: 31 },
    { lastLesson: "B1-13" },
    { name: "<img onerror=alert()>" },
    { name: "  " },
    { name: "x".repeat(25) },
    { name: "x\n" },
    { script: "run()" },
    { xp: { "2023-2-29": 10 } },
    { xp: { "2024-02-29": 10 } },
    { xp: { "2026-2-9": -10 } },
    { xp: JSON.parse('{"__proto__":42}') },
    { xp: [] },
    { done: ["A2-12"] },
    { done: ["A1-2", "A1-2"] },
    { saved: ["A2-1-3"] },
    { saved: ["w10"] },
    { review: ["w0"] },
    { review: [null] },
    { resume: { "A1-0": { pos: 7, errors: 0 } } },
    { resume: { "A1-0": { pos: 6, errors: 4 } } },
  ]) {
    const bad = { ...user, ...invalid };
    assert.throws(() => decodeBackup(JSON.stringify(bad)));
    assert.equal(saveUser(bad), false);
  }
  assert.deepEqual([...data], before);
  assert.deepEqual(loadUser(), { user });
});

test("profile names allow Unicode names and punctuation without markup", () => {
  for (const name of [
    "阿明",
    "Müller",
    "डॉ. शर्मा",
    "Zoë O’Neill",
    "Anne-Marie",
  ])
    assert.equal(validName(name), true);
  for (const name of [
    "<script>",
    " ",
    "alert(1)",
    "data:text/html",
    "a\u0000b",
  ])
    assert.equal(validName(name), false);
});

test("when a local record is damaged the last good copy can still be recovered", () => {
  const user = example();
  saveUser(user, "a");
  const [key] = data.keys();
  saveUser({ ...user, name: "Alex" }, "a");
  data.set(key, "{truncated");
  const recovered = loadUser("a");
  assert.deepEqual(recovered.user, user);
  assert.ok(recovered.warning);
  assert.equal(data.get(key), "{truncated");
  assert.deepEqual(loadUser("b"), { user: freshUser() });
});

test("a quota error reports failure and keeps the current record readable", () => {
  const user = example();
  saveUser(user);
  const [primary] = data.keys();
  const write = localStorage.setItem;
  localStorage.setItem = (key, value) => {
    if (key === primary) throw new Error("quota");
    write(key, value);
  };
  assert.equal(saveUser(freshUser()), false);
  assert.deepEqual(loadUser(), { user });
});

test("blocked storage allows a portable backup while reporting failed saves", () => {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      throw new Error("blocked");
    },
  });
  const loaded = loadUser();
  assert.ok(loaded.warning);
  assert.deepEqual(loaded.user, freshUser());
  assert.equal(saveUser(example()), false);
  assert.equal(getRevision("a"), 0);
  assert.throws(() => setRevision("a", 1));
  assert.deepEqual(decodeBackup(encodeBackup(example())), example());
});
