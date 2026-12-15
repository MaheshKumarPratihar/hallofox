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
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { speak } from "./Audio";
import { stories, type Story } from "./stories";
import type { Level } from "./course";
import "./scenes.css";

const speakers = ["Fina", "Bruno"];

function Character({ fox, speaking }: { fox: boolean; speaking: boolean }) {
  const fur = fox ? "#fc8b2f" : "#b46b47";
  const shirt = fox ? "#278c84" : "#545486";
  const ink = "#402433";
  return (
    <g
      transform={fox ? "translate(175 176)" : "translate(505 176) scale(-1 1)"}
    >
      <g className={speaking ? "talker" : ""}>
        <g className="torso">
          <path d="M-89 123Q-80 32 -14 33Q59 25 77 123" fill={shirt} />
          <path
            d="M-46 48 Q-4 113 40 48"
            fill="none"
            stroke="#fff4cc"
            strokeWidth="11"
          />
          <path
            d="M-78 93 Q-36 103 -8 119"
            fill="none"
            stroke="#17263d"
            strokeWidth="10"
            opacity=".12"
          />
          <g className="head">
            {[-1, 1].map((side) => (
              <g key={side} transform={`scale(${side} 1)`}>
                {fox ? (
                  <>
                    <path
                      d="M35 -60Q84 -130 88 -99Q103 -40 79 -9Z"
                      fill={fur}
                    />
                    <path d="M50 -53L79 -90Q88 -58 73 -33Z" fill="#ad432b" />
                  </>
                ) : (
                  <>
                    <circle cx="69" cy="-57" r="32" fill={fur} />
                    <circle cx="69" cy="-57" r="18" fill="#774037" />
                  </>
                )}
              </g>
            ))}
            <path
              fill={fur}
              d={
                fox
                  ? "M-100 11Q-92 -26 -67 -51Q-12 -103 51 -64Q83 -41 98 11Q55 67 5 64Q-58 66 -100 11"
                  : "M-89 -2C-89 -109 90 -109 90 -2C90 89 -89 89 -89 -2"
              }
            />
            <path d="M-25 -65Q-45 -94 -15 -73Q-18 -94 13 -71" fill={fur} />
            {fox ? (
              <path
                d="M-98 13Q-52 -22 14 19Q63 -16 97 12Q58 67 6 65Q-59 67 -98 13"
                fill="#fff5da"
              />
            ) : (
              <ellipse cx="13" cy="21" rx="46" ry="33" fill="#f3bf85" />
            )}
            <g className="eyes">
              {[-25, 55].map((x) => (
                <g key={x}>
                  <ellipse cx={x} cy="-15" rx="8" ry="12" fill={ink} />
                  <circle cx={x + 2} cy="-20" r="3" fill="white" />
                  <path
                    d={`M${x - 10} -37 q8 -8 19 -3`}
                    fill="none"
                    stroke={ink}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </g>
              ))}
            </g>
            <ellipse
              cx="-53"
              cy="9"
              rx="13"
              ry="6"
              fill="#ee805a"
              opacity=".6"
            />
            <ellipse
              cx="73"
              cy="9"
              rx="10"
              ry="5"
              fill="#ee805a"
              opacity=".6"
            />
            <path d="M2 7C1 -4 35 -4 34 7Q18 32 2 7" fill={ink} />
            <path
              className="mouth"
              d="M3 27Q17 33 32 27C29 51 9 51 3 27"
              fill={ink}
              stroke={ink}
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {!fox && (
              <g stroke={ink} strokeWidth="4" fill="none">
                <circle cx="-24" cy="-13" r="26" />
                <circle cx="55" cy="-13" r="26" />
                <path d="M2 -15Q16 -25 29 -15M-50 -19L-86 -27" />
              </g>
            )}
          </g>
        </g>
        <g className="paw">
          <path
            d="M53 118Q86 116 93 86"
            stroke={shirt}
            strokeWidth="43"
            fill="none"
          />
          <ellipse
            cx="94"
            cy="77"
            rx="20"
            ry="24"
            fill={fox ? "#80443a" : fur}
          />
        </g>
        {speaking && (
          <path
            d="M108 -14l11 -7m-8 22h15m-18 15 11 7"
            stroke={shirt}
            strokeWidth="6"
            strokeLinecap="round"
          />
        )}
      </g>
    </g>
  );
}

function Cup({ x, dark }: { x: number; dark?: boolean }) {
  return (
    <g transform={`translate(${x} 293)`}>
      <ellipse rx="51" ry="8" fill="#874131" opacity=".18" />
      <ellipse cy="-4" rx="42" ry="6" fill="#fff5dc" />
      <circle
        cx="25"
        cy="-25"
        r="12"
        stroke="#fff5dc"
        strokeWidth="7"
        fill="none"
      />
      <path d="M-29 -40H29Q29 -2 0 -4Q-29 -2 -29 -40" fill="#fff5dc" />
      <ellipse cy="-40" rx="29" ry="7" fill="white" />
      <ellipse cy="-40" rx="24" ry="4" fill={dark ? "#643520" : "#d5772f"} />
      <path
        className="steam"
        d="M-7 -50Q-14 -58 -7 -65T-7 -79M6 -53Q-1 -60 6 -68"
        stroke="white"
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </g>
  );
}

function Cafe({
  speaker,
  playing,
  level,
}: {
  speaker: number;
  playing: boolean;
  level: Level;
}) {
  const evening = level.startsWith("C");
  const rain = level === "A2";
  return (
    <svg
      className={playing ? "cafe playing" : "cafe"}
      viewBox="0 0 680 330"
      aria-hidden="true"
    >
      <rect
        width="680"
        height="330"
        fill={evening ? "#c4b8ed" : rain ? "#acd6ea" : "#bfebff"}
      />
      <circle
        cx="432"
        cy="80"
        r="35"
        fill={evening ? "#fff6cf" : rain ? "#dbf4ff" : "#ffda79"}
      />
      <path
        d="M0 85h115v27h87v28h60v-36h44v83h70v-51h34v-32h63V89h122v29h85v170H0"
        fill="#736bac"
        opacity=".22"
      />
      <g fill="#4a839c">
        <path d="M335 219l4 -121h4l4 121" />
        <path d="M341 86V43" stroke="#4a839c" strokeWidth="3" />
        <circle cx="341" cy="100" r="15" />
        <rect x="322" y="98" width="38" height="6" rx="3" />
      </g>
      <path
        d="M0 170Q95 115 189 171Q228 148 275 183Q323 156 363 183Q430 121 526 151Q601 107 680 158V280H0"
        fill="#7fae80"
      />
      <path
        d="M0 187Q37 156 95 194T212 201Q259 172 297 204Q371 159 469 201Q540 150 619 191L680 162V280H0"
        fill="#4a947e"
      />
      {rain && (
        <g
          className="rain"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".7"
        >
          {Array.from({ length: 55 }, (_, i) => (
            <path key={i} d={`M${(i * 53) % 697} ${(i * 79) % 171}l-5 12`} />
          ))}
        </g>
      )}
      <path d="M0 225H680" stroke="#f8cb97" strokeWidth="15" />
      <rect x="4" width="23" height="300" fill="#ba6953" />
      <rect x="653" width="23" height="300" fill="#ba6953" />
      {Array.from({ length: 10 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${i * 68} 0)`}
          d="M0 0H68V22C68 61 0 61 0 22Z"
          fill={i % 2 === 0 ? "#fff5d6" : "#f56c4a"}
        />
      ))}
      <rect y="0" width="680" height="19" fill="#fff" opacity=".16" />
      {rain && (
        <g transform="translate(48 180) rotate(-8)">
          <path
            d="M0 85V5Q0 -11 11 -11Q22 -11 22 5"
            fill="none"
            stroke="#573934"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M-21 17L0 123L21 17Q12 11 0 17Q-10 11 -21 17"
            fill="#ffcd1b"
          />
          <path d="M0 17L0 123L12 15Q6 13 0 17" fill="#f3a90c" />
          <path d="M-16 45H16" stroke="#a96438" strokeWidth="6" />
        </g>
      )}
      <Character fox speaking={speaker === 0} />
      <Character fox={false} speaking={speaker === 1} />
      <rect y="267" width="680" height="63" fill="#efb372" />
      <rect y="267" width="680" height="8" fill="#ffd7a3" />
      <rect y="319" width="680" height="11" fill="#cf7d51" />
      <Cup x={170} />
      <Cup x={510} dark />
      {level === "B1" || level === "B2" ? (
        <g transform="translate(340 285) rotate(-6)">
          <rect x="-63" y="-35" width="126" height="52" rx="6" fill="#704a64" />
          <rect x="-62" y="-40" width="124" height="52" rx="5" fill="#fff3d4" />
          <path
            d="M-62 -40Q-35 -50 0 -41Q30 -53 62 -40V5Q30 -6 0 4Q-35 -5 -62 5Z"
            fill="#fffdfa"
          />
          <path d="M0 -41V5" stroke="#f4d0a6" strokeWidth="3" />
          {[-1, 1].map((side) => (
            <path
              key={side}
              d="M10 -30H50M10 -22H42M10 -14H47"
              transform={`scale(${side} 1)`}
              stroke="#b3bfcb"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ))}
          <path d="M9 1V23L16 17L23 23V-2Z" fill="#ec674d" />
        </g>
      ) : (
        <g>
          <ellipse
            cx="340"
            cy="299"
            rx="77"
            ry="9"
            fill="#a14a34"
            opacity=".22"
          />
          <ellipse cx="340" cy="293" rx="72" ry="11" fill="#def9ff" />
          <path d="M288 251H390V291L288 286Z" fill="#984e2d" />
          <path d="M288 269L390 267V276L288 275Z" fill="#fbd988" />
          <path
            d="M288 251L365 234Q389 234 390 251V258L288 260Z"
            fill="#fff4cf"
          />
          <path
            d="M347 234Q345 215 362 212"
            stroke="#317867"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="347" cy="234" r="12" fill="#e34746" />
        </g>
      )}
    </svg>
  );
}

function Episode({ level, story }: { level: Level; story: Story }) {
  const [line, setLine] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [english, setEnglish] = useState(true);
  const [sound, setSound] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [finished, setFinished] = useState(false);
  const [replay, setReplay] = useState(0);
  const [answer, setAnswer] = useState<number>();
  const transcript = useRef<HTMLDivElement>(null);
  const [de, en] = story.lines[line];
  const last = line === story.lines.length - 1;

  useEffect(() => {
    const hide = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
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
  }, [line, english]);

  useEffect(() => {
    if (!playing) return;
    let timer: number;
    const schedule = (delay: number) => {
      timer = window.setTimeout(() => {
        if (last) {
          setPlaying(false);
          setFinished(true);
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

  function jump(index: number) {
    if (index === line) setReplay((count) => count + 1);
    setLine(index);
    setFinished(false);
  }

  return (
    <section className="scenes" aria-label="Animated German conversation">
      <div className="scene-layout">
        <article className="scene-stage">
          <div className="scene-top">
            <div>
              <small>
                {level} · <span lang="de">CAFÉ AM PARK</span>
              </small>
              <h2>{story.title}</h2>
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
          </div>
          <Cafe level={level} speaker={line % 2} playing={playing} />
          <div
            className="scene-caption"
            data-speaker={line % 2}
            aria-live="polite"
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
              <button
                type="button"
                className="primary"
                onClick={() => {
                  if (finished) jump(0);
                  setPlaying(!playing);
                }}
              >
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
        <section className="scene-script" aria-label="Transcript">
          <h2>Transcript</h2>
          <div className="scene-lines" ref={transcript}>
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
        </section>
      </div>
      <section className="scene-quiz" aria-label="Comprehension check">
        <small>QUICK CHECK</small>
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
              onClick={() => {
                setPlaying(false);
                setAnswer(i);
              }}
              aria-pressed={i === answer}
            >
              {option}
              {i === answer && answer === story.correct && <Check size={19} />}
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
    </section>
  );
}

export default function Scenes({ level }: { level: string }) {
  const key = Object.hasOwn(stories, level) ? (level as Level) : "A1";
  return <Episode key={key} level={key} story={stories[key]} />;
}
