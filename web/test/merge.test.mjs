import assert from "node:assert/strict";
import test from "node:test";
import { freshUser, decodeBackup, encodeBackup } from "../app/storage.ts";
import { merge, sameUser } from "../app/merge.ts";

const day = "2026-2-9";
const next = "2026-10-12";
const firstPractice = "a644a642-c58e-4e06-9bad-43e22ea7ea00";
const secondPractice = "de06585e-bc7b-4b9e-8ad6-c74b50917f60";
const profile = (fields) => ({ ...freshUser(), ...fields });

test("object key order and ID insertion order do not trigger sync", () => {
  const a = profile({
    saved: ["A1-8-0", "w2"],
    resume: { "A1-7": { pos: 4, errors: 1 }, "C2-2": { pos: 1, errors: 0 } },
    awards: { [firstPractice]: day, [secondPractice]: next },
    xp: { [day]: 10, [next]: 10 },
  });
  const b = profile({
    xp: { [next]: 10, [day]: 10 },
    awards: { [secondPractice]: next, [firstPractice]: day },
    resume: { "C2-2": { errors: 0, pos: 1 }, "A1-7": { errors: 1, pos: 4 } },
    saved: ["w2", "A1-8-0"],
  });
  assert.equal(sameUser(a, b), true);
  assert.equal(sameUser(freshUser(), profile({ awards: {} })), true);
  for (const change of [
    { goal: 20 },
    { name: "Lea" },
    { level: "B2" },
    { lastLesson: "A1-7" },
    { saved: ["A1-8-0", "w1"] },
    { done: ["C1-3"] },
    { review: ["B1-1-2"] },
    { awards: { [firstPractice]: next, [secondPractice]: day } },
    { xp: { [day]: 20, [next]: 10 } },
    { resume: { ...a.resume, "A1-7": { pos: 4, errors: 2 } } },
  ])
    assert.equal(sameUser({ ...a, ...change }, b), false);
  assert.deepEqual(merge(a, a, b).conflicts, []);
});

test("concurrent saves and removals in both directions preserve independent changes", () => {
  const base = profile({
    saved: ["w0", "w1", "w2"],
    review: ["A1-0-0", "A2-0-1"],
  });
  const local = {
    ...base,
    name: "Ida",
    saved: ["w1", "w2", "w3"],
    review: ["A1-0-0", "B2-1-0"],
  };
  const remote = {
    ...base,
    goal: 50,
    saved: ["w0", "w2", "w4"],
    review: ["A2-0-1", "B1-0-2"],
  };
  const expected = profile({
    name: "Ida",
    goal: 50,
    saved: ["w2", "w3", "w4"],
    review: ["B2-1-0", "B1-0-2"],
  });
  const { user, conflicts } = merge(base, local, remote);
  assert.deepEqual(user, expected);
  assert.deepEqual(conflicts, []);
  assert.ok(sameUser(merge(base, remote, local).user, expected));
  assert.ok(sameUser(merge(base, local, user).user, expected));
});

test("conflict choices affect only the incompatible preferences and lesson checkpoint", () => {
  const base = profile({ resume: { "A1-6": { pos: 1, errors: 0 } } });
  const local = profile({
    name: "Anna",
    level: "B1",
    goal: 20,
    saved: ["w2"],
    resume: { "A1-6": { pos: 3, errors: 0 }, "C2-3": { pos: 2, errors: 0 } },
    lastLesson: "C2-3",
  });
  const remote = profile({
    name: "Mia",
    level: "B2",
    goal: 50,
    review: ["A2-0-0"],
    resume: { "A1-6": { pos: 5, errors: 1 }, "B2-2": { pos: 1, errors: 0 } },
    lastLesson: "B2-2",
  });
  const before = structuredClone([base, local, remote]);
  for (const choice of [undefined, "local", "remote"]) {
    const { user, conflicts } = merge(base, local, remote, choice);
    const preferred = choice === "remote" ? remote : local;
    assert.deepEqual(conflicts, [
      "Profile name",
      "German level",
      "Daily goal",
      "A1 lesson 7 progress",
    ]);
    assert.deepEqual(user, {
      ...preferred,
      saved: local.saved,
      review: remote.review,
      lastLesson: "C2-3",
      resume: {
        ...local.resume,
        ...remote.resume,
        "A1-6": preferred.resume["A1-6"],
      },
    });
    user.resume["A1-6"].errors = 3;
  }
  assert.deepEqual([base, local, remote], before);
});

test("an edit versus removing a checkpoint is resolvable, and a first completion wins", () => {
  const base = profile({
    resume: { "A1-0": { pos: 2, errors: 0 } },
    lastLesson: "A1-0",
  });
  const local = profile({
    resume: { "A1-0": { pos: 4, errors: 1 } },
    lastLesson: "A1-0",
  });
  const removed = freshUser();
  const result = merge(base, local, removed, "remote");
  assert.deepEqual(result.conflicts, ["A1 lesson 1 progress"]);
  assert.deepEqual(result.user, removed);
  const completed = profile({
    done: ["A1-0"],
    awards: { "A1-0": day },
    xp: { [day]: 10 },
  });
  assert.deepEqual(merge(base, local, completed), {
    user: completed,
    conflicts: [],
  });
  const revisiting = {
    ...completed,
    ...{ resume: local.resume, lastLesson: local.lastLesson },
  };
  assert.deepEqual(merge(completed, completed, revisiting).user, revisiting);
});

test("independent lessons and practice awards on the same day add once, including retries", () => {
  const base = profile({
    xp: { [day]: 30 },
    awards: { "A1-0": day },
    done: ["A1-0"],
  });
  const local = profile({
    xp: { [day]: 60 },
    awards: { ...base.awards, "A1-1": day, "A1-2": day, [firstPractice]: day },
    done: ["A1-0", "A1-1", "A1-2"],
  });
  const remote = profile({
    xp: { [day]: 60 },
    awards: { ...base.awards, "A1-1": day, "A1-3": day, [secondPractice]: day },
    done: ["A1-0", "A1-1", "A1-3"],
  });
  const { user, conflicts } = merge(base, local, remote);
  assert.deepEqual(conflicts, []);
  assert.deepEqual(user.done, ["A1-0", "A1-1", "A1-2", "A1-3"]);
  assert.deepEqual(user.awards, { ...local.awards, ...remote.awards });
  assert.deepEqual(user.xp, { [day]: 80 });
  assert.deepEqual(decodeBackup(encodeBackup(user)), user);
  for (const replay of [
    merge(base, local, user),
    merge(base, user, remote),
    merge(base, user, user),
    merge(user, user, user),
  ]) {
    assert.ok(sameUser(replay.user, user));
    assert.deepEqual(replay.conflicts, []);
  }
});

test("two offline first completions on different dates are credited to the earlier date", () => {
  const a = profile({
    done: ["C2-11"],
    xp: { [day]: 10 },
    awards: { "C2-11": day },
  });
  const b = profile({
    done: ["C2-11"],
    xp: { [next]: 10 },
    awards: { "C2-11": next },
  });
  for (const [left, right] of [
    [a, b],
    [b, a],
  ]) {
    assert.deepEqual(merge(freshUser(), left, right).user, a);
  }
});

test("overlapping legacy totals are retained separately from new award IDs", () => {
  const old = profile({ xp: { [day]: 30 } });
  const local = profile({
    xp: { [day]: 50, [next]: 10 },
    awards: { [firstPractice]: day },
  });
  const remote = profile({
    xp: { [day]: 40 },
    awards: { [secondPractice]: day },
  });
  const merged = merge(old, local, remote).user;
  assert.deepEqual(merged.xp, { [day]: 60, [next]: 10 });
  assert.deepEqual(merge(old, local, merged).user, merged);
  assert.deepEqual(merge(old, old, old).user, old);
});
