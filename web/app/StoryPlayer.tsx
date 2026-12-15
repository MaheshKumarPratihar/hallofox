"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Languages,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { speak } from "./Audio";
import type { Series } from "./StoryShelf";
import type { Level } from "./course";
import "./scenes.css";

const speakers = ["Fina", "Bruno"];

export default function StoryPlayer({
  level,
  show,
  close,
}: {
  level: Level;
  show: Series;
  close: () => void;
}) {
  const { Scene, place, scripts } = show;
  const story = scripts[level];
  const dialog = useRef<HTMLDialogElement>(null);
  const [line, setLine] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [english, setEnglish] = useState(true);
  const [sound, setSound] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [finished, setFinished] = useState(false);
  const [replay, setReplay] = useState(0);
  const [quiz, showQuiz] = useState(false);
  const [answer, setAnswer] = useState<number>();
  const transcript = useRef<HTMLDivElement>(null);
  const [de, en, cue] = story.lines[line];
  const last = line === story.lines.length - 1;

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    const hide = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      element.close();
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);

  useEffect(() => {
    const list = transcript.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!active || !list) return;
    if (
      active.offsetTop < list.scrollTop ||
      active.offsetTop + active.offsetHeight >
        list.scrollTop + list.clientHeight
    ) {
      list.scrollTop = active.offsetTop;
    }
  }, [line, english, quiz]);

  useEffect(() => {
    if (!playing) return;
    let timer: number;
    const schedule = (delay: number) => {
      timer = window.setTimeout(() => {
        if (last) {
          setPlaying(false);
          setFinished(true);
          showQuiz(true);
        } else setLine(line + 1);
      }, delay);
    };
    const silent = () => schedule(Math.max(3200, de.split(" ").length * 560));
    const stop = sound
      ? speak(
          de,
          false,
          () => {
            setUnavailable(true);
            setSound(false);
          },
          () => schedule(1100),
        )
      : silent();
    return () => {
      stop?.();
      window.clearTimeout(timer);
    };
  }, [de, last, line, playing, sound, replay]);

  function toggle() {
    if (finished) jump(0);
    if (!playing) showQuiz(false);
    setPlaying(!playing);
  }

  function jump(index: number) {
    if (index === line) setReplay((count) => count + 1);
    setLine(index);
    setFinished(false);
    showQuiz(false);
  }

  return (
    <dialog
      ref={dialog}
      className="story-dialog"
      aria-labelledby="story-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="scene-top">
        <div>
          <small>
            {level} · <span lang="de">{place}</span>
          </small>
          <h2 id="story-title">{story.title}</h2>
        </div>
        <button
          type="button"
          className="audio"
          aria-label="German audio"
          aria-pressed={sound}
          onClick={() => {
            setSound(!sound);
            setUnavailable(false);
          }}
        >
          {sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
        <button
          type="button"
          className="plain"
          aria-label="Close story"
          onClick={close}
        >
          <X size={23} />
        </button>
      </div>
      <div className="scene-layout">
        <article className="scene-stage">
          <button
            type="button"
            className="scene-screen"
            aria-label={playing ? "Pause animation" : "Play animation"}
            onClick={toggle}
            data-paused={!playing}
            data-cue={cue}
            data-shot={line === 0 || last ? "wide" : speakers[line % 2]}
          >
            <Scene level={level} speaker={line % 2} />
            {!playing && (
              <span>
                {finished ? <RotateCcw /> : <Play fill="currentColor" />}
              </span>
            )}
          </button>
          <div
            className="scene-caption"
            data-speaker={line % 2}
            aria-live={sound && playing ? "off" : "polite"}
            aria-atomic="true"
          >
            <small>{speakers[line % 2]}</small>
            <h3 lang="de">{de}</h3>
            {english && <p>{en}</p>}
          </div>
          <div className="scene-controls">
            <div className="scene-progress">
              <progress
                aria-label="Story progress"
                max={story.lines.length}
                value={line + 1}
              />
              <span>
                {line + 1} / {story.lines.length}
              </span>
            </div>
            <div className="scene-buttons">
              <button
                type="button"
                className="scene-icon"
                aria-label="Replay story"
                title="Replay story"
                onClick={() => {
                  jump(0);
                  setPlaying(true);
                }}
              >
                <RotateCcw size={19} />
              </button>
              <button
                type="button"
                className="scene-icon"
                aria-label="Previous line"
                disabled={line === 0}
                onClick={() => jump(line - 1)}
              >
                <ChevronLeft size={22} />
              </button>
              <button type="button" className="primary" onClick={toggle}>
                {playing ? (
                  <Pause size={17} fill="currentColor" />
                ) : (
                  <Play size={17} fill="currentColor" />
                )}
                {playing ? "Pause" : finished ? "Replay" : "Play"}
              </button>
              <button
                type="button"
                className="scene-icon"
                aria-label="Next line"
                disabled={last}
                onClick={() => jump(line + 1)}
              >
                <ChevronRight size={22} />
              </button>
              <button
                type="button"
                className="translate"
                aria-label="English captions"
                aria-pressed={english}
                onClick={() => setEnglish(!english)}
              >
                <Languages size={18} />
                <span>English</span>
              </button>
            </div>
            {unavailable && (
              <p className="scene-notice" role="status">
                No local German voice available. Playing with captions.
              </p>
            )}
          </div>
        </article>
        <section className="scene-script" aria-label="Story activities">
          <div className="tabs">
            <button
              type="button"
              aria-pressed={!quiz}
              className={!quiz ? "chosen" : ""}
              onClick={() => showQuiz(false)}
            >
              Transcript
            </button>
            <button
              type="button"
              aria-pressed={quiz}
              className={quiz ? "chosen" : ""}
              onClick={() => {
                setPlaying(false);
                showQuiz(true);
              }}
            >
              Quick check
            </button>
          </div>
          {!quiz ? (
            <div
              className="scene-lines"
              ref={transcript}
              role="region"
              aria-label="Transcript"
            >
              {story.lines.map(([german, translation], i) => (
                <button
                  key={i}
                  type="button"
                  aria-current={i === line ? "true" : undefined}
                  onClick={() => jump(i)}
                >
                  <small>{speakers[i % 2]}</small>
                  <strong lang="de">{german}</strong>
                  {english && <span>{translation}</span>}
                </button>
              ))}
            </div>
          ) : (
            <section className="scene-quiz" aria-label="Comprehension check">
              <h2>{story.question}</h2>
              <div>
                {story.options.map((option, i) => (
                  <button
                    key={i}
                    type="button"
                    className={
                      "option" +
                      (i === answer
                        ? answer === story.correct
                          ? " right"
                          : " wrong"
                        : "")
                    }
                    onClick={() => setAnswer(i)}
                    aria-pressed={i === answer}
                  >
                    {option}
                    {i === answer && answer === story.correct && (
                      <Check size={19} />
                    )}
                  </button>
                ))}
              </div>
              <p role="status">
                {answer !== undefined &&
                  (answer === story.correct ? (
                    <>
                      <b>Correct!</b> {story.explanation}
                    </>
                  ) : (
                    "Listen or read again and try another answer."
                  ))}
              </p>
            </section>
          )}
        </section>
      </div>
    </dialog>
  );
}
