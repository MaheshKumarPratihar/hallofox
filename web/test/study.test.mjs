import test from "node:test";
import assert from "node:assert/strict";
import { complete, streak, totalXP, membership } from "../app/study.ts";
import { freshUser, decodeBackup, encodeBackup } from "../app/storage.ts";
test("completing an attempt clears resume and retrying it never duplicates XP", () => {
  const learner = freshUser();
  learner.resume["A1-0"] = { pos: 6, errors: 1 };
  const u = complete(learner, "A1-0", "A1-0", "2026-12-15");
  const second = complete(
    decodeBackup(encodeBackup(u)),
    "A1-0",
    "A1-0",
    "2026-12-16",
  );
  assert.deepEqual(second, u);
  assert.deepEqual(u.resume, {});
  assert.equal(totalXP(u), 10);
  assert.deepEqual(u.done, ["A1-0"]);
  const again = complete(u, crypto.randomUUID(), "A1-0", "2026-12-16");
  assert.equal(totalXP(again), 20);
  assert.equal(again.done.length, 1);
  assert.equal(streak(again, new Date(2026, 11, 17)), 2);
  assert.equal(streak(again, new Date(2026, 11, 18)), 0);
});
test("a mistake stays in review once until a successful attempt", () => {
  const pending = membership([], "A1-0-0", true);
  assert.deepEqual(membership(pending, "A1-0-0", true), pending);
  assert.deepEqual(membership(pending, "A1-0-0", false), []);
});
