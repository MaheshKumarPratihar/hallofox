/**
 * A backup carries only study data. It never contains account IDs, OAuth
 * credentials or a sync revision. Restoring it replaces a profile, so importing
 * the same file twice has no effect on XP. Decoding performs no writes.
 *
 * The original guest key stays readable and untouched. Each new profile keeps
 * its own last good snapshot. Changing the serving origin, browser, or device
 * requires exporting a file first unless account sync is available.
 */
import type { Level } from "./course";

export type User = {
  name: string;
  level: Level;
  goal: number;
  xp: Record<string, number>;
  done: string[];
  saved: string[];
  review: string[];
  lastLesson?: string;
  // Stable attempt ID to study date. The daily totals already include these awards.
  awards?: Record<string, string>;
  resume: Record<string, { pos: number; errors: number }>;
};

export function freshUser(): User {
  return {
    name: "Learner",
    level: "A1",
    goal: 30,
    xp: {},
    done: [],
    saved: [],
    review: [],
    resume: {},
  };
}

export function validName(name: string): boolean {
  return (
    typeof name === "string" &&
    name.length <= 24 &&
    name === name.trim() &&
    /[\p{L}\p{N}]/u.test(name) &&
    /^[\p{L}\p{M}\p{N} .'’\-]+$/u.test(name)
  );
}

const courseVersion = "2026-12";
const format = "hallofox-progress";
const maxLength = 2 * 1024 * 1024;
const lesson = /^[ABC][12]-(?:[0-9]|1[01])$/;
const phrase = /^[ABC][12]-(?:[0-9]|1[01])-[0-2]$/;
const dailyWord = /^w[0-9]$/;

function requireValid(value: unknown): asserts value {
  if (!value) throw new Error("Choose a valid Hallofox progress backup.");
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function integer(value: unknown, min: number, max: number): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= min &&
    value <= max
  );
}

function ids(
  value: unknown,
  pattern: RegExp,
  includeDaily = false,
): value is string[] {
  return (
    Array.isArray(value) &&
    [...value].every(
      (id) =>
        typeof id === "string" &&
        (pattern.test(id) || (includeDaily && dailyWord.test(id))),
    ) &&
    new Set(value).size === value.length
  );
}

// The original dashboard keys XP by local calendar day without leading zeros.
function validDay(key: string) {
  if (!/^[1-9]\d{3}-\d{1,2}-\d{1,2}$/.test(key)) return false;
  const [year, month, day] = key.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    key === [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()].join("-")
  );
}

function validate(value: unknown): User {
  requireValid(object(value));
  const { name, level, goal, xp, done, saved, review, resume } = value;
  requireValid(
    Object.keys(value).length ===
      8 + Number("lastLesson" in value) + Number("awards" in value),
  );
  requireValid(
    value.lastLesson === undefined ||
      (typeof value.lastLesson === "string" && lesson.test(value.lastLesson)),
  );
  requireValid(typeof name === "string" && validName(name));
  requireValid(typeof level === "string" && /^[ABC][12]$/.test(level));
  requireValid(typeof goal === "number" && [10, 20, 30, 50].includes(goal));
  requireValid(
    ids(done, lesson) && ids(saved, phrase, true) && ids(review, phrase),
  );
  requireValid(object(xp) && object(resume));
  for (const [day, points] of Object.entries(xp)) {
    requireValid(validDay(day) && integer(points, 0, 1_000_000));
  }
  if ("awards" in value) {
    requireValid(object(value.awards));
    const minimum: Record<string, number> = {};
    for (const [id, date] of Object.entries(value.awards)) {
      requireValid(
        lesson.test(id) ||
          /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id),
      );
      requireValid(typeof date === "string" && validDay(date));
      minimum[date] = (minimum[date] ?? 0) + 10;
      requireValid(integer(xp[date], minimum[date], 1_000_000));
    }
  }
  for (const [id, step] of Object.entries(resume)) {
    requireValid(
      lesson.test(id) && object(step) && Object.keys(step).length === 2,
    );
    requireValid(integer(step.pos, 1, 6) && integer(step.errors, 0, 3));
  }
  return value as User;
}

function counts(user: User) {
  return {
    done: user.done.length,
    saved: user.saved.length,
    resume: Object.keys(user.resume).length,
    review: user.review.length,
    activeDays: Object.keys(user.xp).length,
  };
}

function serialize(user: User, portable: boolean): string {
  validate(user);
  const metadata = portable
    ? {
        courseVersion,
        exportedAt: new Date().toISOString(),
        counts: counts(user),
      }
    : {};
  const text = JSON.stringify({ format, version: 2, ...metadata, user });
  requireValid(text.length <= maxLength);
  return text;
}

export function encodeBackup(user: User): string {
  return serialize(user, true);
}

export function decodeBackup(text: string): User {
  requireValid(typeof text === "string" && text.length <= maxLength);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("This file is not a readable Hallofox backup.");
  }
  requireValid(object(raw));
  if ("format" in raw) {
    requireValid(raw.format === format && raw.version === 2);
    const user = validate(raw.user);
    if (Object.keys(raw).length === 3) return user;
    requireValid(
      Object.keys(raw).length === 6 && raw.courseVersion === courseVersion,
    );
    requireValid(
      typeof raw.exportedAt === "string" &&
        Number.isFinite(Date.parse(raw.exportedAt)),
    );
    const expected = Object.entries(counts(user));
    const actual = raw.counts;
    requireValid(
      object(actual) && Object.keys(actual).length === expected.length,
    );
    requireValid(expected.every(([key, n]) => actual[key] === n));
    return user;
  }
  // Existing local records and raw sync payloads have no backup envelope.
  return validate({ review: [], ...raw });
}

function profileKey(accountId?: string) {
  if (accountId === undefined) return "hallofox-v2";
  if (typeof accountId !== "string" || !accountId.trim())
    throw new Error("Missing account ID.");
  return "hallofox-v2:account:" + encodeURIComponent(accountId);
}

export function loadUser(accountId?: string): { user: User; warning?: string } {
  try {
    const key = profileKey(accountId);
    const candidates = [key, key + ":previous"];
    if (accountId === undefined) candidates.push("hallofox-v1");
    let damaged = false;
    for (const candidate of candidates) {
      const text = localStorage.getItem(candidate);
      if (text === null) continue;
      try {
        const user = decodeBackup(text);
        if (damaged)
          return {
            user,
            warning:
              "Your latest save was unreadable. An earlier copy was recovered.",
          };
        return { user };
      } catch {
        damaged = true;
      }
    }
    if (damaged)
      return {
        user: freshUser(),
        warning:
          "Saved progress is unreadable. Restore a backup before continuing.",
      };
    return { user: freshUser() };
  } catch {
    return {
      user: freshUser(),
      warning:
        "Browser storage is unavailable. Download your progress before closing this page.",
    };
  }
}

export function saveUser(user: User, accountId?: string): boolean {
  try {
    const key = profileKey(accountId);
    const text = serialize(user, false);
    const current = localStorage.getItem(key);
    if (current === text) return true;
    if (current !== null) {
      let readable = false;
      try {
        decodeBackup(current);
        readable = true;
      } catch {
        // Preserve the last good snapshot if the primary copy was corrupt.
      }
      if (readable) localStorage.setItem(key + ":previous", current);
    }
    // A failed setItem leaves the old primary value in place.
    localStorage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

// Revisions belong to a specific cloud account. A missing revision must cause
// a remote comparison, never a blind overwrite of existing cloud progress.
export function getRevision(accountId: string): number {
  try {
    const raw = localStorage.getItem(profileKey(accountId) + ":revision");
    if (raw === null || !/^\d+$/.test(raw)) return 0;
    const revision = Number(raw);
    return Number.isSafeInteger(revision) ? revision : 0;
  } catch {
    return 0;
  }
}

/** Throws on failed persistence so callers can report an unconfirmed sync. */
export function setRevision(accountId: string, revision: number): void {
  if (!integer(revision, 0, Number.MAX_SAFE_INTEGER))
    throw new Error("Invalid progress revision.");
  localStorage.setItem(profileKey(accountId) + ":revision", String(revision));
}
