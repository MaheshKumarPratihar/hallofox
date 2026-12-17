"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  ChartNoAxesColumn,
  ChevronDown,
  Clapperboard,
  Dumbbell,
  Flame,
  NotebookText,
  UserRound,
} from "lucide-react";
import { course, type Level } from "./course";
import { entries } from "./catalog";
import {
  complete,
  lessonModes,
  membership,
  sample,
  streak,
  totalXP,
  type Session,
} from "./study";
import { useConnection, useProfile, type Connection } from "./useProfile";
import {
  Learn,
  Practice,
  Progress,
  Vocabulary,
  modes,
  type PracticeMode,
  Bolt,
} from "./StudyViews";
import Settings, { type Panel } from "./Settings";
import StoryShelf from "./StoryShelf";
import LessonPlayer from "./LessonPlayer";
import { useFeedback } from "./Feedback";

const pages = {
  Learn: BookOpen,
  Practice: Dumbbell,
  Stories: Clapperboard,
  Vocabulary: NotebookText,
  Progress: ChartNoAxesColumn,
};
type Page = keyof typeof pages;

export default function Home() {
  const { connection, offline, warning } = useConnection();
  if (!connection)
    return (
      <div className="loading" role="status">
        <img src="/assets/fox.svg" width={52} height={50} alt="" />
        Opening Hallofox…
      </div>
    );
  return (
    <App
      key={connection.accountId ?? "device"}
      connection={connection}
      offline={offline}
      warning={warning}
    />
  );
}

function App({
  connection,
  offline,
  warning,
}: {
  connection: Connection;
  offline: boolean;
  warning: string;
}) {
  const profile = useProfile(connection);
  const feedback = useFeedback();
  const { user, update } = profile;
  const [page, setPage] = useState<Page>("Learn");
  const [panel, setPanel] = useState<Panel>();
  const [session, start] = useState<Session>();
  const level = user.level;
  const bookmark = (id: string) =>
    update((u) => ({
      ...u,
      saved: membership(u.saved, id, !u.saved.includes(id)),
    }));
  const editGoal = () => setPanel("goal");
  const common = { user, bookmark, editGoal };
  function visit(next: Page) {
    setPage(next);
    window.scrollTo(0, 0);
  }
  function choose(level: Level) {
    update((u) => ({ ...u, level }));
    setPanel(undefined);
    if (page === "Progress") visit("Learn");
  }
  function openLesson(level: Level, index: number) {
    const lesson = level + "-" + index;
    const resume = user.resume[lesson];
    start({
      level,
      lesson,
      title: course[level][index][0],
      attempt: user.done.includes(lesson) ? crypto.randomUUID() : lesson,
      steps: lessonModes.map((mode, i) => ({
        mode,
        id: lesson + "-" + (i % 3),
      })),
      pos: resume?.pos ?? 0,
      errors: resume?.errors ?? 0,
    });
  }
  function practice(type: PracticeMode) {
    const pool = type === "review" ? user.review : Object.keys(entries);
    const ids = sample(
      pool.filter((id) => id.startsWith(level + "-")),
      5,
    );
    if (ids.length)
      start({
        level,
        title: modes[type][0],
        pos: 0,
        errors: 0,
        attempt: crypto.randomUUID(),
        steps: ids.map((id) => ({
          mode: type === "review" ? "meaning" : type,
          id,
        })),
      });
  }

  useEffect(() => {
    document.title = page + " · Hallofox";
  }, [page]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const lesson = params.get("lesson");
    if (lesson && /^[ABC][12]-(?:[0-9]|1[01])$/.test(lesson)) {
      const [level, index] = lesson.split("-");
      choose(level as Level);
      openLesson(level as Level, Number(index));
    } else if (params.get("settings") === "reminders") setPanel("reminders");
    else if (params.get("settings") === "account") setPanel("account");
    else return;
    history.replaceState(null, "", location.pathname);
  }, []);

  const hasName = user.name !== "Learner";
  const showSignIn = connection.client && !connection.accountId;
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="brand" onClick={() => visit("Learn")}>
            <img src="/assets/fox.svg" alt="" width={43} height={40} />
            Hallofox
          </button>
          <nav aria-label="Main">
            {(Object.keys(pages) as Page[]).map((name) => {
              const Icon = pages[name];
              return (
                <button
                  key={name}
                  onClick={() => visit(name)}
                  aria-current={page === name ? "page" : undefined}
                >
                  <Icon size={20} />
                  {name}
                </button>
              );
            })}
          </nav>
          <div className="stats">
            <button
              onClick={() => visit("Progress")}
              aria-label={streak(user) + " day streak"}
            >
              <Flame size={23} stroke="#fb6b28" fill="#ff973b" />
              {streak(user)}
            </button>
            <button onClick={editGoal} aria-label="Set daily goal">
              <Bolt />
              {totalXP(user)} XP
            </button>
            <button
              className={showSignIn ? "sign-in" : "avatar"}
              onClick={() => setPanel("account")}
              aria-label={
                showSignIn
                  ? "Sign in or open profile and settings"
                  : "Profile and settings"
              }
              aria-haspopup="dialog"
            >
              {showSignIn ? (
                "Sign in"
              ) : hasName ? (
                [...user.name][0].toUpperCase()
              ) : (
                <UserRound size={22} />
              )}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="pagehead">
          <h1>
            {page === "Learn" ? (
              <>
                <span lang="de">
                  Guten Tag{hasName ? ", " + user.name : ""}!
                </span>{" "}
                <span className="wave" aria-hidden>
                  👋
                </span>
              </>
            ) : (
              page
            )}
          </h1>
          <button
            className="level"
            onClick={() => setPanel("levels")}
            aria-label={"Change level, German " + level}
          >
            <span className="flag" />
            German <b>{level}</b>
            <ChevronDown size={17} />
          </button>
        </div>
        {(warning || profile.error) && (
          <p role="alert" className="notice">
            {profile.error || warning}
          </p>
        )}
        {connection.accountId && profile.status !== "Synced" && (
          <button className="sync-state" onClick={() => setPanel("account")}>
            {profile.status} · Manage sync
          </button>
        )}
        {page === "Learn" && (
          <Learn
            {...common}
            start={openLesson}
            seeAll={() => visit("Stories")}
            invitation={feedback?.invitation}
          />
        )}
        {page === "Practice" && <Practice user={user} begin={practice} />}
        {page === "Vocabulary" && (
          <Vocabulary key={level} user={user} bookmark={bookmark} />
        )}
        {page === "Stories" && <StoryShelf key={level} level={level} />}
        {page === "Progress" && (
          <Progress
            {...common}
            choose={choose}
            account={() => setPanel("backup")}
          />
        )}
        <footer>
          <button onClick={() => setPanel("account")}>
            {profile.error ? "Check storage" : profile.status}
            {offline && " · Available offline"}
          </button>
          {feedback?.link}
          <button onClick={() => setPanel("backup")}>Back up progress</button>
        </footer>
      </main>
      {feedback?.dialog}
      {panel && (
        <Settings
          panel={panel}
          choose={choose}
          close={() => setPanel(undefined)}
          profile={profile}
          connection={connection}
          offline={offline}
        />
      )}
      {session && (
        <LessonPlayer
          {...session}
          saved={user.saved}
          onBookmark={bookmark}
          onClose={() => start(undefined)}
          onGrade={(id, ok) =>
            update((u) => ({ ...u, review: membership(u.review, id, !ok) }))
          }
          onAdvance={(pos, errors) => {
            const { lesson } = session;
            if (lesson)
              update((u) => ({
                ...u,
                lastLesson: lesson,
                resume: { ...u.resume, [lesson]: { pos, errors } },
              }));
          }}
          onFinish={() =>
            update((u) => complete(u, session.attempt, session.lesson))
          }
        />
      )}
    </>
  );
}
