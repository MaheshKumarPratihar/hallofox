import { useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowRight,
  Blocks,
  Bookmark,
  Check,
  ChevronRight,
  Clock,
  Headphones,
  Languages,
  Mic,
  Pencil,
  Play,
  RotateCcw,
  Zap,
} from "lucide-react";
import { course, levels, type Level } from "./course";
import { entries, lessonCount, words } from "./catalog";
import { dateKey, streak, totalXP } from "./study";
import type { User } from "./storage";
import { AudioButton } from "./Audio";
import StoryShelf from "./StoryShelf";
import "./greeting.css";

export const modes = {
  listen: [
    "Listening",
    Headphones,
    "Hear a phrase and choose its English meaning.",
  ],
  order: [
    "Sentence builder",
    Blocks,
    "Put the words into German sentence order.",
  ],
  speak: ["Pronunciation", Mic, "Listen, record yourself and compare the two."],
  meaning: [
    "Translation",
    Languages,
    "Choose the German translation of an English phrase.",
  ],
  review: [
    "Review mistakes",
    RotateCcw,
    "Recall phrases you missed in earlier exercises.",
  ],
} as const;
export type PracticeMode = keyof typeof modes;
export type Views = { user: User; bookmark: (id: string) => void };
type DashboardProps = Views & { editGoal: () => void };

function Save({ user, bookmark, id }: Views & { id: string }) {
  const saved = user.saved.includes(id);
  return (
    <button
      className={"plain bookmark " + (saved ? "selected" : "")}
      aria-pressed={saved}
      aria-label={saved ? "Remove bookmark" : "Save to vocabulary"}
      onClick={() => bookmark(id)}
    >
      <Bookmark size={21} />
    </button>
  );
}

function Sidebar({ user, bookmark, editGoal }: DashboardProps) {
  const d = new Date(),
    i =
      Math.floor(
        Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000,
      ) % words.length;
  const [de, en, example, translation, emoji] = words[i];
  const xp = user.xp[dateKey()] ?? 0;
  const day = (d.getDay() + 6) % 7;
  return (
    <aside>
      <section className="panel goal">
        <div className="section-title">
          <h2>Daily goal</h2>
          <button
            aria-label="Edit daily goal"
            onClick={editGoal}
            className="plain"
          >
            <Pencil size={17} />
          </button>
        </div>
        <div className="goal-content">
          <div
            className="ring"
            style={
              {
                "--pct": Math.min(100, (xp / user.goal) * 100) + "%",
              } as CSSProperties
            }
          >
            <Bolt />
          </div>
          <div>
            <strong>
              {xp} <span>/ {user.goal} XP</span>
            </strong>
            <p>
              {xp >= user.goal
                ? "Daily goal reached!"
                : xp
                  ? "One session earns 10 XP."
                  : "Complete a lesson to earn XP."}
            </p>
          </div>
        </div>
        <div className="week">
          {[..."MTWTFSS"].map((letter, i) => {
            const points = user.xp[dateKey(i - day)] || 0;
            return (
              <div
                key={i}
                className={
                  (i === day ? "today " : "") + (points ? "earned" : "")
                }
                title={points + " XP"}
              >
                <span>{letter}</span>
                <b>{points > 0 && <Check size={16} />}</b>
              </div>
            );
          })}
        </div>
      </section>
      <section className="panel word">
        <div className="section-title">
          <h2>Word of the day</h2>
          <Save user={user} bookmark={bookmark} id={"w" + i} />
        </div>
        <div className="term">
          <span lang="de">{de}</span>
          <AudioButton text={de} />
        </div>
        <p>{en}</p>
        <span className="word-art" aria-hidden>
          {emoji}
        </span>
        <div className="example">
          <strong lang="de">{example}</strong>
          <p>{translation}</p>
        </div>
      </section>
    </aside>
  );
}

export function Bolt() {
  return <Zap size={22} stroke="#f7a912" fill="#ffb619" />;
}

export function Learn(
  props: DashboardProps & {
    start: (level: Level, index: number) => void;
    seeAll: () => void;
    invitation?: ReactNode;
  },
) {
  const { user, start } = props;
  const { level, done, resume, lastLesson } = user;
  const lessons = course[level];
  const id = (i: number) => level + "-" + i;
  const pending = lessons.findIndex((_, j) => !done.includes(id(j)));
  const last =
    lastLesson?.startsWith(level + "-") && resume[lastLesson]
      ? Number(lastLesson.split("-")[1])
      : -1;
  const i = last >= 0 ? last : Math.max(pending, 0);
  const [title, subtitle] = lessons[i];
  const n = lessons.filter((_, j) => done.includes(id(j))).length;
  return (
    <>
      <section className="hero">
        <div className="art" />
        <svg className="flight" viewBox="0 0 220 100" aria-hidden="true">
          <path
            d="M5 88C66 97 120 29 78 30S82 119 189 21"
            fill="none"
            stroke="#fff"
            strokeWidth="3"
            strokeDasharray="6 8"
            strokeLinecap="round"
          />
          <g className="plane">
            <path fill="#fff" d="M-25 -14L25 0 -25 14 -14 0Z" />
            <path fill="#4692c7" d="M-14 0L25 0 -13 8 -20 16Z" />
            <path fill="#88c3e8" d="M-13 6L25 0 -15 14Z" />
          </g>
        </svg>
        <div className="intro">
          <div className="eyebrow">
            {level} <span>•</span> LESSON {i + 1}
          </div>
          <h2>{title}</h2>
          <p>
            {level === "A1" && i === 0
              ? "Learn to greet people and introduce yourself."
              : subtitle + "."}
          </p>
          <div className="start">
            <button className="primary" onClick={() => start(level, i)}>
              {resume[id(i)]
                ? "Continue lesson"
                : pending < 0
                  ? "Review lesson"
                  : "Start lesson"}{" "}
              <ArrowRight size={20} />
            </button>
            <span>
              <Clock size={17} />5 min
            </span>
          </div>
        </div>
        <div className="greeting">
          <AudioButton text="Hallo!" showText />
        </div>
      </section>
      {props.invitation}
      <StoryShelf key={level} level={level} seeAll={props.seeAll} />
      <div className="columns">
        <section>
          <div className="section-title">
            <h2>Learning path</h2>
            <span>
              {n} of {lessons.length} completed
            </span>
          </div>
          <div className="path">
            {lessons.map(([name, sub, emoji], j) => {
              const active = i === j,
                finished = done.includes(id(j));
              return (
                <button
                  className={"row " + (active ? "active" : "")}
                  key={j}
                  onClick={() => start(level, j)}
                >
                  <span className={"tile color" + (j % 6)} aria-hidden>
                    {emoji}
                  </span>
                  <span className="row-copy">
                    <small>LESSON {j + 1}</small>
                    <strong>{name}</strong>
                    <span>{sub}</span>
                  </span>
                  {resume[id(j)] && <span className="badge">In progress</span>}
                  <span className={"circle " + (finished ? "done" : "")}>
                    {finished ? (
                      <Check size={22} aria-label="Completed" />
                    ) : active ? (
                      <Play size={18} />
                    ) : (
                      <ChevronRight size={21} />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
        <Sidebar {...props} />
      </div>
    </>
  );
}

export function Practice({
  user,
  begin,
}: {
  user: User;
  begin: (mode: PracticeMode) => void;
}) {
  const errors = user.review.filter((id) =>
    id.startsWith(user.level + "-"),
  ).length;
  return (
    <>
      <p className="lead">
        Practise up to five phrases from {user.level} · {levels[user.level]}.
      </p>
      <div className="grid">
        {(Object.keys(modes) as PracticeMode[]).map((type, i) => {
          const [label, Icon, detail] = modes[type];
          const empty = type === "review" && !errors;
          return (
            <button
              key={type}
              className="panel mode"
              disabled={empty}
              onClick={() => begin(type)}
            >
              <span className={"tile color" + i}>
                <Icon size={28} />
              </span>
              <h2>{label}</h2>
              <p>{detail}</p>
              {empty ? (
                <p>No mistakes to review at this level.</p>
              ) : (
                <strong>
                  {type === "review" ? errors + " to review" : "Start practice"}{" "}
                  <ArrowRight size={20} />
                </strong>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}

export function Vocabulary({ user, bookmark }: Views) {
  const [query, search] = useState("");
  const [saved, filter] = useState(false);
  const matches = Object.entries(entries).filter(
    ([id, e]) =>
      (saved ? user.saved.includes(id) : e.level === user.level) &&
      (e.de + " " + e.en).toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <div className="tools">
        <div className="tabs">
          {[false, true].map((f) => (
            <button
              key={String(f)}
              className={f === saved ? "chosen" : ""}
              aria-pressed={saved === f}
              onClick={() => {
                filter(f);
                search("");
              }}
            >
              {f
                ? "Saved (" + user.saved.length + ")"
                : user.level + " collection"}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Search vocabulary"
          placeholder="Search German or English"
          value={query}
          onChange={(event) => search(event.target.value)}
        />
      </div>
      <div id="entries">
        {matches.map(([id, e]) => (
          <article key={id} className="panel entry">
            <AudioButton text={e.de} />
            <div>
              <small>
                {e.level} · {e.topic}
              </small>
              <h3 lang="de">{e.de}</h3>
              <p>{e.en}</p>
            </div>
            <Save id={id} user={user} bookmark={bookmark} />
          </article>
        ))}
        {!matches.length && (
          <p className="empty">
            {query
              ? "No matching phrases."
              : "Use the bookmark icon to save words and phrases from any level."}
          </p>
        )}
      </div>
    </>
  );
}

export function Progress(
  props: DashboardProps & {
    choose: (level: Level) => void;
    account: () => void;
  },
) {
  const { user } = props;
  return (
    <div className="columns progress">
      <section className="panel">
        <h2>Course progress</h2>
        <p>
          {user.done.length} of {lessonCount} lessons completed ·{" "}
          {totalXP(user)} XP · {streak(user)} day streak
        </p>
        {(Object.keys(levels) as Level[]).map((level) => {
          const n = user.done.filter((id) => id.startsWith(level + "-")).length,
            total = course[level].length;
          return (
            <button
              key={level}
              className="progress-entry"
              onClick={() => props.choose(level)}
            >
              <strong>
                {level} · {levels[level]}
              </strong>
              <span>
                {n} / {total}
              </span>
              <progress
                aria-label={level + " progress"}
                max={total}
                value={n}
              />
            </button>
          );
        })}
        <p>
          These are practice lessons. Completing them does not certify a CEFR
          level.
        </p>
        <button className="secondary mt-4" onClick={props.account}>
          Manage progress and backups
        </button>
      </section>
      <Sidebar {...props} />
    </div>
  );
}
