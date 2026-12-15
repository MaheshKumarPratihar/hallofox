"use client";

import { ArrowRight, Bookmark, Check, Lightbulb, X, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AudioButton, Pronunciation } from "./Audio";
import { entries } from "./catalog";

type Step = {
  mode: "study" | "listen" | "order" | "meaning" | "speak";
  id: string;
};

type LessonProps = {
  title: string;
  level: string;
  steps: Step[];
  pos: number;
  errors: number;
  saved: string[];
  onBookmark: (id: string) => void;
  onGrade: (id: string, correct: boolean) => void;
  onAdvance: (pos: number, errors: number) => void;
  onFinish: () => void;
  onClose: () => void;
};

const headings = {
  study: "Learn the phrase",
  listen: "What did you hear?",
  order: "Build the German sentence",
  meaning: "Choose the German translation",
  speak: "Say it out loud",
};

function graded({ mode }: Step) {
  return mode !== "study" && mode !== "speak";
}

function shuffle<T>(values: T[]) {
  const shuffled = values.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function choices(level: string, answer: string) {
  const ids = [answer];
  const normal = (text: string) =>
    text
      .trim()
      .toLowerCase()
      .replace(/[.!?]+$/, "");
  const pool = Object.keys(entries).filter((id) => id.startsWith(level + "-"));
  for (const id of shuffle(pool)) {
    // Don't offer two options with either the same question or the same answer.
    if (
      ids.some(
        (other) =>
          normal(entries[id].de) === normal(entries[other].de) ||
          normal(entries[id].en) === normal(entries[other].en),
      )
    )
      continue;
    ids.push(id);
    if (ids.length === 3) break;
  }
  return shuffle(ids);
}

function ListeningPrompt({ text }: { text: string }) {
  const [transcript, setTranscript] = useState(false);
  const reveal = useCallback(() => setTranscript(true), []);
  return (
    <>
      <div className="sound">
        <AudioButton text={text} onUnavailable={reveal} autoPlay />
        <AudioButton text={text} onUnavailable={reveal} slow />
      </div>
      <div className="listening-text" role="status">
        {transcript ? (
          <p lang="de">{text}</p>
        ) : (
          <button type="button" onClick={reveal}>
            Show transcript
          </button>
        )}
      </div>
    </>
  );
}

type ExerciseProps = Pick<
  LessonProps,
  "level" | "saved" | "onBookmark" | "onGrade"
> & {
  step: Step;
  last: boolean;
  onNext: (mistake: boolean) => void;
};

function Exercise({
  level,
  step,
  last,
  saved,
  onBookmark,
  onGrade,
  onNext,
}: ExerciseProps) {
  const { mode, id } = step;
  const { de, en, tip } = entries[id];
  const listening = mode === "listen";
  const ordering = mode === "order";
  const words = de.split(" ");
  const [bank] = useState(() => {
    const values = shuffle(words.map((_, i) => i));
    if (values.every((v, i) => words[v] === words[i])) values.reverse();
    return values;
  });
  const [picked, setPicked] = useState<number[]>([]);
  const [options] = useState(() =>
    listening || mode === "meaning" ? choices(level, id) : [],
  );
  const [answer, setAnswer] = useState<string | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  const answered = answer !== null;
  const correct = answer === id;
  const checkOrder = ordering && !answered;
  const canAdvance = checkOrder
    ? picked.length === words.length
    : answered || !graded(step);
  const bookmarked = saved.includes(id);
  const bookmark = (
    <button
      type="button"
      className={"plain bookmark" + (bookmarked ? " selected" : "")}
      aria-label={bookmarked ? "Remove bookmark" : "Save to vocabulary"}
      aria-pressed={bookmarked}
      onClick={() => onBookmark(id)}
    >
      <Bookmark size={21} />
    </button>
  );

  useEffect(() => {
    if (answered) next.current?.focus();
  }, [answered]);

  function grade(selected: string) {
    if (answered) return;
    setAnswer(selected);
    onGrade(id, selected === id);
  }

  return (
    <>
      <h2 id="lesson-heading">{headings[mode]}</h2>
      {!graded(step) && (
        <>
          <div className="phrase">
            {bookmark}
            <h2 lang="de">{de}</h2>
            <p>{en}</p>
            {mode === "study" && (
              <div className="sound">
                <AudioButton text={de} />
                <AudioButton text={de} slow />
              </div>
            )}
          </div>
          {mode === "speak" ? (
            <Pronunciation text={de} />
          ) : (
            <div className="hint">
              <Lightbulb size={22} />
              <div>
                <b>{level === "A1" ? "German tip" : "Lesson tip"}</b>
                <p>{tip}</p>
              </div>
            </div>
          )}
        </>
      )}
      {graded(step) &&
        (listening ? (
          <ListeningPrompt text={de} />
        ) : (
          <p className="question">{en}</p>
        ))}
      {ordering && (
        <>
          <div id="answer" aria-live="polite">
            {!picked.length && <span>Tap the words in order</span>}
            {picked.map((v) => (
              <button
                type="button"
                key={v}
                lang="de"
                disabled={answered}
                title="Remove word"
                onClick={() => setPicked(picked.filter((i) => i !== v))}
              >
                {words[v]}
              </button>
            ))}
          </div>
          <div id="bank">
            {bank.map((v) => (
              <button
                type="button"
                key={v}
                lang="de"
                disabled={answered || picked.includes(v)}
                onClick={() => setPicked([...picked, v])}
              >
                {words[v]}
              </button>
            ))}
          </div>
        </>
      )}
      {options.map((choice) => {
        const result = !answered
          ? ""
          : choice === id
            ? " right"
            : choice === answer
              ? " wrong"
              : "";
        return (
          <button
            type="button"
            key={choice}
            lang={listening ? "en" : "de"}
            className={"option" + result}
            disabled={answered}
            onClick={() => grade(choice)}
          >
            {listening ? entries[choice].en : entries[choice].de}
            {answered && choice === id && <Check size={18} />}
            {answered && choice === answer && !correct && <X size={18} />}
          </button>
        );
      })}
      <div id="feedback" role="status">
        {answered && (
          <div className={"feedback " + (correct ? "right" : "wrong")}>
            <div>
              {correct ? <b lang="de">Sehr gut!</b> : <b>Review the phrase</b>}
              <p>
                <span lang="de">{de}</span> — {en}
              </p>
            </div>
            <AudioButton text={de} />
            {bookmark}
          </div>
        )}
      </div>
      <div className="footer">
        <button
          type="button"
          ref={next}
          className="primary"
          disabled={!canAdvance}
          onClick={() => {
            if (checkOrder)
              grade(picked.map((i) => words[i]).join(" ") === de ? id : "");
            else onNext(answered && !correct);
          }}
        >
          {checkOrder ? "Check answer" : last ? "Finish" : "Continue"}{" "}
          <ArrowRight size={20} />
        </button>
      </div>
    </>
  );
}

export default function LessonPlayer(props: LessonProps) {
  const {
    title,
    level,
    steps,
    saved,
    onGrade,
    onBookmark,
    onClose,
    onAdvance,
    onFinish,
  } = props;
  const [position, setPosition] = useState(props.pos);
  const [errors, setErrors] = useState(props.errors);
  const dialog = useRef<HTMLDialogElement>(null);
  const focus = useRef<HTMLButtonElement>(null);
  const step = steps[position];
  const total = steps.filter(graded).length;

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  useEffect(() => {
    if (dialog.current) dialog.current.scrollTop = 0;
    focus.current?.focus({ preventScroll: true });
  }, [position]);

  function advance(mistake: boolean) {
    const count = errors + Number(mistake);
    const next = position + 1;
    setPosition(next);
    setErrors(count);
    if (next === steps.length) onFinish();
    else onAdvance(next, count);
  }

  return (
    <dialog
      ref={dialog}
      className={step ? "lesson" : ""}
      aria-labelledby="lesson-heading"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {step ? (
        <>
          <div className="section-title">
            <strong>
              {level} · {title}
            </strong>
            <span>
              {position + 1} / {steps.length}
            </span>
            <button
              ref={focus}
              type="button"
              className="plain"
              aria-label="Close"
              onClick={onClose}
            >
              <X size={23} />
            </button>
          </div>
          <progress
            aria-label="Exercise progress"
            max={steps.length}
            value={position + 1}
          />
          <Exercise
            key={position}
            step={step}
            level={level}
            last={position === steps.length - 1}
            saved={saved}
            onBookmark={onBookmark}
            onGrade={onGrade}
            onNext={advance}
          />
        </>
      ) : (
        <div className="finish">
          <img src="/assets/fox.svg" width={82} height={77} alt="" />
          <h2 id="lesson-heading" lang="de">
            Geschafft!
          </h2>
          <p>
            You finished {title}
            {/[.!?]$/.test(title) ? "" : "."}
          </p>
          <div>
            <Zap size={24} stroke="#eda017" fill="#ffb619" /> +10 XP{" "}
            {total > 0 && (
              <>
                {" "}
                · {total - errors} of {total} correct
              </>
            )}
          </div>
          <button
            type="button"
            ref={focus}
            className="primary"
            onClick={onClose}
          >
            Done <Check size={16} />
          </button>
        </div>
      )}
    </dialog>
  );
}
