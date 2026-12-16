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
import { stopSpeech } from "./Audio";
import type { Series } from "./StoryShelf";
import type { Level } from "./course";
import voices from "./voices.json";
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
  const track = `${show.id}-${level}` as const;
  const { cues } = voices[track];
  const audio = useRef<HTMLAudioElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [line, setLine] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [english, setEnglish] = useState(true);
  const [sound, setSound] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [finished, setFinished] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [quiz, showQuiz] = useState(false);
  const [answer, setAnswer] = useState<number>();
  const transcript = useRef<HTMLDivElement>(null);
  const [de, en, cue] = story.lines[line];
  const last = line === story.lines.length - 1;

  useLayoutEffect(() => {
    const element = dialog.current!;
    const player = audio.current!;
    const path = `/assets/voices/${track}.mp3`;
    stopSpeech();
    player.src = document.getElementById(path)?.textContent || path;
    element.showModal();
    const hide = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      player.pause();
      element.close();
      document.removeEventListener("visibilitychange", hide);
    };
  }, [track]);

  useLayoutEffect(() => {
    const player = audio.current!;
    player.playbackRate = speed;
  }, [speed, unavailable]);

  useLayoutEffect(() => {
    const player = audio.current!;
    if (!playing || unavailable) {
      player.pause();
      return;
    }
    player.play().catch((error) => {
      if (audio.current !== player || error.name === "AbortError") return;
      // Some mobile browsers require another tap within the dialog.
      if (error.name === "NotAllowedError") setPlaying(false);
      else setUnavailable(true);
    });
  }, [playing, unavailable]);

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

  function finish() {
    setPlaying(false);
    setFinished(true);
    showQuiz(true);
  }

  // Only a missing or undecodable track needs a timer. Muting keeps the
  // normal media clock running so unmuting always resumes at the right word.
  useEffect(() => {
    if (!playing || !unavailable) return;
    const delay = Math.max(3200, de.split(" ").length * 560) / speed;
    const timer = window.setTimeout(() => {
      if (last) finish();
      else setLine(line + 1);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [de, last, line, playing, unavailable, speed]);

  function toggle() {
    if (finished) jump(0);
    if (!playing) showQuiz(false);
    setPlaying(!playing);
  }

  function jump(index: number) {
    if (!unavailable) audio.current!.currentTime = cues[index];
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
      <audio
        ref={audio}
        muted={!sound}
        onError={() => setUnavailable(true)}
        onTimeUpdate={({ currentTarget }) => {
          if (unavailable) return;
          const time = currentTarget.currentTime;
          const next = cues.findIndex((start) => start > time + 0.001);
          setLine(next === -1 ? cues.length - 1 : Math.max(0, next - 1));
        }}
        onPause={({ currentTarget }) => {
          if (
            currentTarget.paused &&
            !currentTarget.ended &&
            !currentTarget.error
          )
            setPlaying(false);
        }}
        onEnded={finish}
      />
      <div className="scene-top">
        <div>
          <small>
            {level} · <span lang="de">{place}</span>
          </small>
          <h2 id="story-title">{story.title}</h2>
        </div>
        <select
          aria-label="Playback speed"
          value={speed}
          onChange={(event) => setSpeed(Number(event.target.value))}
        >
          <option value="0.75">0.75×</option>
          <option value="0.9">0.9×</option>
          <option value="1">1×</option>
        </select>
        <button
          type="button"
          className="audio"
          aria-label="German audio"
          aria-pressed={sound && !unavailable}
          onClick={() => {
            if (unavailable) {
              const player = audio.current!;
              player.load();
              player.currentTime = cues[line];
              setUnavailable(false);
              setSound(true);
            } else setSound(!sound);
          }}
        >
          {sound && !unavailable ? (
            <Volume2 size={20} />
          ) : (
            <VolumeX size={20} />
          )}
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
            aria-live={sound && playing && !unavailable ? "off" : "polite"}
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
                Audio unavailable. Use the speaker button to retry or follow the
                captions.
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
                  onClick={() => {
                    jump(i);
                    setPlaying(true);
                  }}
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
