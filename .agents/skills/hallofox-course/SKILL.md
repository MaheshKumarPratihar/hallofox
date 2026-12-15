---
name: hallofox-course
description: Add or review Hallofox German lessons, stories, translations and exercise content while preserving saved learner history. Use for curriculum edits and quiz behavior.
---

Read web/app/course.ts and the affected exercise code. Identify the CEFR target and a concrete task the learner should be able to perform. Check gender, case, word order, punctuation, register and idiomatic English. Keep the lesson note relevant to the phrase.

Existing level, lesson and phrase indices are persisted IDs. Append new content. If moving or removing an entry is essential, provide an explicit migration and a backup fixture proving the old bookmark and progress still resolve. Keep vocabulary, answer keys and listening prompts derived from the same source. Avoid duplicate valid choices. For stories include captions and a usable silent reading mode.

Run the course tests from web, then complete a changed lesson on a phone-width viewport. Verify an incorrect answer, a bookmark, closing and resuming, and the final award. Report any language content that still needs a native review.
