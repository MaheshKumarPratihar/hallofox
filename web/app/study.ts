import type { User } from "./storage";

export function dateKey(offset = 0, date = new Date()) {
  const d = new Date(date);
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
}

export const totalXP = (u: User) =>
  Object.values(u.xp).reduce((a, b) => a + b, 0);

export function streak(u: User, date = new Date()) {
  const start = u.xp[dateKey(0, date)] ? 0 : 1;
  let days = 0;
  while (u.xp[dateKey(-days - start, date)]) days++;
  return days;
}

export function complete(
  user: User,
  attempt: string,
  lesson?: string,
  day = dateKey(),
): User {
  if (user.awards?.[attempt]) return user;
  const resume = { ...user.resume };
  if (lesson) delete resume[lesson];
  const updated = {
    ...user,
    resume,
    done:
      lesson && !user.done.includes(lesson)
        ? [...user.done, lesson]
        : user.done,
    awards: { ...user.awards, [attempt]: day },
    xp: { ...user.xp, [day]: (user.xp[day] ?? 0) + 10 },
  };
  if (updated.lastLesson === lesson) delete updated.lastLesson;
  return updated;
}

export function membership(ids: string[], id: string, include: boolean) {
  if (ids.includes(id) === include) return ids;
  return include ? [...ids, id] : ids.filter((value) => value !== id);
}

export const lessonModes = [
  "study",
  "study",
  "study",
  "listen",
  "order",
  "meaning",
  "speak",
] as const;
export type Mode = (typeof lessonModes)[number];
export type Session = {
  title: string;
  level: User["level"];
  lesson?: string;
  attempt: string;
  steps: { mode: Mode; id: string }[];
  pos: number;
  errors: number;
};
export function sample<T>(rows: T[], limit: number) {
  const pool = rows.slice();
  const result: T[] = [];
  while (result.length < limit && pool.length) {
    const i = Math.floor(Math.random() * pool.length);
    result.push(pool.splice(i, 1)[0]);
  }
  return result;
}
