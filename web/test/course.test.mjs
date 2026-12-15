import assert from "node:assert/strict";
import test from "node:test";
import { beginnerNotes, course, levels } from "../app/course.ts";

test("A1 through C2 each contain twelve complete lesson records", () => {
  const keys = ["A1", "A2", "B1", "B2", "C1", "C2"];
  assert.deepEqual(Object.keys(levels), keys);
  assert.deepEqual(Object.keys(course), keys);
  for (const [level, lessons] of Object.entries(course)) {
    assert.equal(lessons.length, 12, level);
    for (const [index, lesson] of lessons.entries()) {
      const label = level + "-" + index;
      assert.equal(lesson.length, 7, label);
      for (const field of lesson.slice(0, 4)) assert.ok(field.trim(), label);
      for (const pair of lesson.slice(4)) {
        assert.equal(pair.length, 2, label);
        for (const phrase of pair) {
          assert.equal(phrase, phrase.trim(), label);
          assert.match(phrase, /[.!?]$/, label);
        }
        assert.ok(
          pair[0].split(" ").length > 1,
          "Word order needs at least two words in " + label,
        );
      }
    }
  }
});

test("each phrase at a level has a unique German prompt and English translation", () => {
  for (const [level, lessons] of Object.entries(course)) {
    const pairs = lessons.flatMap((lesson) => lesson.slice(4));
    for (const index of [0, 1]) {
      const values = pairs.map((pair) =>
        pair[index]
          .normalize()
          .toLowerCase()
          .replace(/[.,!?]/g, ""),
      );
      assert.equal(new Set(values).size, pairs.length, level);
    }
  }
});

test("every A1 study card has its own English hint", () => {
  assert.equal(beginnerNotes.length, course.A1.length);
  for (const notes of beginnerNotes) {
    assert.equal(notes.length, 3);
    for (const note of notes) assert.ok(note.trim());
  }
});

test("bookmarks from the original course still point to the same German phrases", () => {
  // One old phrase per level, covering the start, middle and end of the original path.
  for (const [level, lesson, phrase, german] of [
    ["A1", 0, 0, "Guten Morgen!"],
    ["A2", 1, 1, "Die Buchung ist auf den Namen Roth."],
    ["B1", 2, 2, "Könnte ich sie umtauschen?"],
    ["B2", 3, 0, "Die Sprecherin erklärte, die Lage sei stabil."],
    ["C1", 4, 1, "Ob das ausreicht, sei dahingestellt."],
    ["C2", 5, 2, "Der Schluss hält einer näheren Prüfung kaum stand."],
  ])
    assert.equal(course[level][lesson][4 + phrase][0], german);
});

test("every story has a complete bilingual conversation and one answer key", async () => {
  const { stories } = await import("../app/stories.ts");
  assert.deepEqual(Object.keys(stories), Object.keys(levels));
  for (const story of Object.values(stories)) {
    assert.ok(story.lines.length >= 4);
    for (const [de, en] of story.lines) {
      assert.ok(de.trim() && en.trim() && de !== en);
    }
    assert.ok(story.question.trim() && story.explanation.trim());
    assert.equal(new Set(story.options).size, 3);
    assert.ok(story.options[story.correct]);
  }
});
