"use client";

import { Mic, Square, Turtle, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import "./player.css";

let current: (() => void) | undefined;

export function stopSpeech() {
  current?.();
}

// Only a listed local voice is safe for offline playback. Some browsers populate
// that list asynchronously, so wait briefly before falling back to reading.
export function speak(
  text: string,
  slow: boolean,
  unavailable: () => void,
  finished?: () => void,
): () => void {
  current?.();
  const synth = window.speechSynthesis;
  if (!synth || !window.SpeechSynthesisUtterance) {
    unavailable();
    return () => {};
  }
  let timer: number;
  let utterance: SpeechSynthesisUtterance | undefined;
  function stop() {
    if (current !== stop) return;
    current = undefined;
    window.clearTimeout(timer);
    synth.removeEventListener("voiceschanged", start);
    if (utterance) {
      utterance.onend = utterance.onerror = utterance.onstart = null;
      synth.cancel();
    }
  }
  function failed() {
    if (current !== stop) return;
    stop();
    unavailable();
  }
  function start() {
    if (current !== stop || utterance) return;
    const voices = synth
      .getVoices()
      .filter((v) => v.localService && /^de([-_]|$)/i.test(v.lang));
    const voice = voices.find((v) => v.lang === "de-DE") ?? voices[0];
    if (!voice) return;
    window.clearTimeout(timer);
    synth.removeEventListener("voiceschanged", start);
    utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = slow ? 0.65 : 0.94;
    utterance.onstart = () => window.clearTimeout(timer);
    utterance.onerror = failed;
    utterance.onend = () => {
      if (current !== stop) return;
      utterance = undefined;
      stop();
      finished?.();
    };
    timer = window.setTimeout(failed, 3500);
    try {
      synth.speak(utterance);
    } catch {
      failed();
    }
  }
  current = stop;
  timer = window.setTimeout(failed, 1300);
  synth.addEventListener("voiceschanged", start);
  start();
  return stop;
}

type AudioProps = {
  showText?: boolean;
  text: string;
  slow?: boolean;
  autoPlay?: boolean;
  disabled?: boolean;
  onPlay?: () => void;
  onUnavailable?: () => void;
};

export function AudioButton({
  text,
  showText,
  slow = false,
  autoPlay,
  disabled,
  onPlay,
  onUnavailable,
}: AudioProps) {
  const stop = useRef<(() => void) | undefined>(undefined);
  const [unavailable, setUnavailable] = useState(false);
  const play = useCallback(() => {
    onPlay?.();
    setUnavailable(false);
    stop.current = speak(text, slow, () => {
      if (onUnavailable) onUnavailable();
      else setUnavailable(true);
    });
  }, [text, slow, onPlay, onUnavailable]);

  useEffect(() => {
    if (autoPlay && !disabled) play();
    return () => stop.current?.();
  }, [autoPlay, disabled, play]);

  useEffect(() => {
    if (unavailable) {
      const timer = window.setTimeout(() => setUnavailable(false), 4500);
      return () => window.clearTimeout(timer);
    }
  }, [unavailable]);

  const label = slow ? "Listen slowly" : "Listen";
  return (
    <>
      <button
        type="button"
        className={slow ? "audio slow" : "audio"}
        disabled={disabled}
        onClick={play}
        title={slow ? label : "Listen in German"}
        aria-label={onUnavailable ? label : label + " • " + text}
      >
        {showText && <span lang="de">{text}</span>}
        {slow ? <Turtle size={21} /> : <Volume2 size={21} />}
      </button>
      {unavailable && (
        <span className="audio-notice" role="status">
          No local German audio available. Try installing a German voice on this
          device.
        </span>
      )}
    </>
  );
}

export function Pronunciation({ text }: { text: string }) {
  const [state, setState] = useState<
    "ready" | "requested" | "recording" | "failed"
  >("ready");
  const [clip, setClip] = useState("");
  const handle = useRef<MediaRecorder | null>(null);
  const pending = useRef(0);
  const limit = useRef<number | undefined>(undefined);
  const player = useRef<HTMLAudioElement>(null);
  const pausePlayback = useCallback(() => player.current?.pause(), []);

  useEffect(() => {
    if (clip) return () => URL.revokeObjectURL(clip);
  }, [clip]);

  const release = useCallback(() => {
    pending.current++;
    window.clearTimeout(limit.current);
    const recorder = handle.current;
    if (!recorder) return;
    handle.current = null;
    recorder.onstop = recorder.onerror = recorder.ondataavailable = null;
    if (recorder.state !== "inactive") recorder.stop();
    recorder.stream.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        release();
        setState("ready");
      }
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      release();
    };
  }, [release]);

  async function record() {
    if (handle.current) {
      if (handle.current.state !== "inactive") handle.current.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setState("failed");
      return;
    }
    current?.();
    pausePlayback();
    setClip("");
    setState("requested");
    const id = ++pending.current;
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // The dialog may close before the learner answers the permission prompt.
      if (pending.current !== id) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const recorder = new MediaRecorder(stream);
      handle.current = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onstop = () => {
        release();
        if (!chunks.length) return setState("failed");
        setClip(
          URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType })),
        );
        setState("ready");
      };
      recorder.onerror = () => {
        release();
        setState("failed");
      };
      recorder.start();
      setState("recording");
      limit.current = window.setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 30_000);
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      if (id === pending.current) {
        release();
        setState("failed");
      }
    }
  }

  const busy = state === "recording" || state === "requested";
  return (
    <>
      <div className="sound">
        <AudioButton text={text} disabled={busy} onPlay={pausePlayback} />
        <AudioButton text={text} disabled={busy} onPlay={pausePlayback} slow />
      </div>
      <div className="recorder">
        <button
          type="button"
          className="secondary"
          disabled={state === "requested"}
          onClick={record}
        >
          {state === "recording" ? (
            <>
              <Square size={18} /> Stop recording
            </>
          ) : (
            <>
              <Mic size={20} /> {clip ? "Record again" : "Record yourself"}
            </>
          )}
        </button>
        <div id="playback" role="status">
          {state === "requested" && "Waiting for microphone permission…"}
          {state === "recording" && "Recording… Up to 30 seconds."}
          {state === "failed" &&
            "Recording unavailable. Check your microphone access, or practise aloud and continue."}
          {state === "ready" &&
            (clip ? (
              <audio
                ref={player}
                src={clip}
                controls
                onPlay={() => current?.()}
                aria-label="Your recording"
              />
            ) : (
              "Compare your voice with the German audio. Recording is optional and stays on this device."
            ))}
        </div>
      </div>
    </>
  );
}
