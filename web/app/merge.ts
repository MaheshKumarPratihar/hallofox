import type { User } from "./storage";

type Step = User["resume"][string] | undefined;
const sameStep = (a: Step, b: Step) =>
  a?.pos === b?.pos && a?.errors === b?.errors;

function sameRecord<T>(
  a: Record<string, T>,
  b: Record<string, T>,
  equal: (a: T, b: T) => boolean = Object.is,
) {
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && equal(a[key], b[key]))
  );
}

function sameIds(a: string[], b: string[]) {
  const ids = new Set(a);
  return ids.size === b.length && b.every((id) => ids.has(id));
}

// Profiles have validated, unique IDs. JSON object order and set insertion order
// can change in transit without changing the learner's progress.
export function sameUser(a: User, b: User): boolean {
  return (
    a.name === b.name &&
    a.level === b.level &&
    a.goal === b.goal &&
    a.lastLesson === b.lastLesson &&
    sameIds(a.done, b.done) &&
    sameIds(a.saved, b.saved) &&
    sameIds(a.review, b.review) &&
    sameRecord(a.xp, b.xp) &&
    sameRecord(a.awards ?? {}, b.awards ?? {}) &&
    sameRecord(a.resume, b.resume, sameStep)
  );
}

function mergeIds(base: string[], local: string[], remote: string[]) {
  // New items survive from either side. An original item stays only if both kept it.
  const before = new Set(base),
    here = new Set(local),
    there = new Set(remote);
  return [...new Set([...local, ...remote])].filter(
    (id) => !before.has(id) || (here.has(id) && there.has(id)),
  );
}

function mergeXP(profiles: User[]) {
  const awards: Record<string, string> = {};
  const xp: User["xp"] = {};
  for (const profile of profiles) {
    const legacy = { ...profile.xp };
    for (const [id, day] of Object.entries(profile.awards ?? {})) {
      legacy[day] -= 10;
      // The same first completion may have occurred on different local days.
      // Compare the unpadded dates numerically and credit the earliest one.
      if (
        !awards[id] ||
        (awards[id] !== day &&
          day.localeCompare(awards[id], "en", { numeric: true }) < 0)
      ) {
        awards[id] = day;
      }
    }
    for (const [day, points] of Object.entries(legacy)) {
      // Older saves have no IDs. Summing their overlapping totals would replay XP.
      if (points > 0 || profile.xp[day] === 0)
        xp[day] = Math.max(xp[day] ?? 0, points);
    }
  }
  for (const day of Object.values(awards)) xp[day] = (xp[day] ?? 0) + 10;
  return Object.keys(awards).length ? { xp, awards } : { xp };
}

export function merge(
  base: User,
  local: User,
  remote: User,
  prefer: "local" | "remote" = "local",
): { user: User; conflicts: string[] } {
  const conflicts: string[] = [];
  function choose<T>(
    label: string,
    before: T,
    here: T,
    there: T,
    equal: (a: T, b: T) => boolean = Object.is,
  ): T {
    if (equal(here, there) || equal(there, before)) return here;
    if (equal(here, before)) return there;
    conflicts.push(label);
    return prefer === "remote" ? there : here;
  }

  const user: User = {
    name: choose("Profile name", base.name, local.name, remote.name),
    level: choose("German level", base.level, local.level, remote.level),
    goal: choose("Daily goal", base.goal, local.goal, remote.goal),
    saved: mergeIds(base.saved, local.saved, remote.saved),
    review: mergeIds(base.review, local.review, remote.review),
    done: [...new Set([...base.done, ...local.done, ...remote.done])],
    resume: {},
    ...mergeXP([base, local, remote]),
  };

  const lessons = new Set([
    ...Object.keys(local.resume),
    ...Object.keys(remote.resume),
  ]);
  for (const id of lessons) {
    // A first completion supersedes an older partial attempt on the other device.
    // Previously completed lessons can still have a review in progress.
    if (
      !base.done.includes(id) &&
      ((local.done.includes(id) && !local.resume[id]) ||
        (remote.done.includes(id) && !remote.resume[id]))
    )
      continue;
    const [level, index] = id.split("-");
    const step = choose<Step>(
      level + " lesson " + (Number(index) + 1) + " progress",
      base.resume[id],
      local.resume[id],
      remote.resume[id],
      sameStep,
    );
    if (step) user.resume[id] = { ...step };
  }
  // The shortcut is a convenience. Keep both active lessons when devices differ.
  const candidates =
    local.lastLesson === base.lastLesson
      ? [remote.lastLesson, local.lastLesson]
      : [local.lastLesson, remote.lastLesson];
  const last = candidates.find((id) => id && user.resume[id]);
  if (last) user.lastLesson = last;
  return { user, conflicts };
}
