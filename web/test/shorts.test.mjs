import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { levels } from "../app/course.ts";
import { berlin, train } from "../app/shorts.ts";
import { stories } from "../app/stories.ts";
import voices from "../app/voices.json" with { type: "json" };

test("each dialogue has a matching MP3 with a timed cue for every speaker turn", () => {
  for (const [show, scripts] of Object.entries({
    berlin,
    cafe: stories,
    train,
  })) {
    for (const level of Object.keys(levels)) {
      const key = `${show}-${level}`;
      const lines = scripts[level].lines.map(([de]) => de);
      const audio = readFileSync(
        new URL(`../public/assets/voices/${key}.mp3`, import.meta.url),
      );
      const { cues, hash } = voices[key];
      assert.equal(
        createHash("sha256")
          .update(lines.join("\n"))
          .update(audio)
          .digest("hex"),
        hash,
        `Rebuild narration for ${key} using docs/narration.md`,
      );
      assert.equal(cues.length, lines.length, key);
      assert.equal(cues[0], 0, key);
      // Tracks use constant 80 kbit/s encoding, or 10,000 bytes per second.
      const duration = audio.length / 10000;
      cues.forEach((start, i) => {
        assert.ok((cues[i + 1] ?? duration) - start > 0.5, key);
      });
    }
  }
});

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
