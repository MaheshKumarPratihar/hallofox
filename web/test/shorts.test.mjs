import assert from "node:assert/strict";
import test from "node:test";
import { levels } from "../app/course.ts";
import { berlin, train } from "../app/shorts.ts";
import { stories } from "../app/stories.ts";

test("each level offers three distinct shorts with bilingual captions and a quick check", () => {
  for (const level of Object.keys(levels)) {
    const shorts = [berlin[level], stories[level], train[level]];
    assert.equal(new Set(shorts.map((story) => story.title)).size, 3, level);
    for (const story of shorts) {
      const { title, lines, question, explanation, correct, options } = story;
      assert.ok(title.trim() && title.length <= 26, title);
      assert.equal(lines.length, 6, title);
      for (const [de, en] of lines) {
        assert.ok(de.trim() && en.trim() && de !== en, title);
      }
      assert.ok(question.trim() && explanation.trim(), title);
      assert.equal(new Set(options.map((text) => text.trim())).size, 3, title);
      assert.ok(
        options.every((text) => text.trim()) && options[correct],
        title,
      );
    }
  }
});
