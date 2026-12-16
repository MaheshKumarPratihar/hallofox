"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, MessageCircleHeart, Send, X } from "lucide-react";
import Dialog from "./Dialog";
import { messageLimit, topics, type Suggestion } from "./suggestions";
import "./feedback.css";

const enabled = process.env.NEXT_PUBLIC_FEEDBACK_ENABLED === "true";
const inviteKey = "hallofox-feedback-after";

function shouldInvite() {
  if (!enabled) return false;
  try {
    return !(Number(localStorage.getItem(inviteKey)) > Date.now());
  } catch {
    return true;
  }
}

export function useFeedback() {
  const [invite, setInvite] = useState(shouldInvite);
  const [open, setOpen] = useState(false);
  if (!enabled) return;

  function snooze(days: number) {
    setInvite(false);
    try {
      localStorage.setItem(inviteKey, String(Date.now() + days * 86_400_000));
    } catch {
      // Dismiss for this visit even when the browser blocks storage.
    }
  }

  return {
    invitation: invite && (
      <section className="feedback-invite" aria-label="Feedback">
        <MessageCircleHeart size={24} aria-hidden />
        <strong>What would make Hallofox better for you?</strong>
        <button aria-haspopup="dialog" onClick={() => setOpen(true)}>
          Share feedback <ArrowRight size={17} />
        </button>
        <button
          className="plain"
          aria-label="Dismiss feedback invitation"
          onClick={() => snooze(30)}
        >
          <X size={18} />
        </button>
      </section>
    ),
    link: (
      <button aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <MessageCircleHeart size={17} /> Share feedback
      </button>
    ),
    dialog: open && (
      <FeedbackForm close={() => setOpen(false)} onSent={() => snooze(90)} />
    ),
  };
}

const prompts = {
  improvement: "What would you change about Hallofox?",
  feature: "What would you like to be able to do?",
  problem: "What went wrong and what did you expect?",
  other: "What would you like us to know?",
};

function FeedbackForm({
  close,
  onSent,
}: {
  close: () => void;
  onSent: () => void;
}) {
  const [category, select] = useState<Suggestion["category"]>("improvement");
  const [message, edit] = useState("");
  const [state, setState] = useState<"draft" | "sending" | "sent">("draft");
  const [error, setError] = useState("");
  const [online, setOnline] = useState(() => navigator.onLine);
  const attempt = useRef<Suggestion>(undefined);
  const sending = state === "sending";

  useEffect(() => {
    const changed = () => setOnline(navigator.onLine);
    window.addEventListener("online", changed);
    window.addEventListener("offline", changed);
    return () => {
      window.removeEventListener("online", changed);
      window.removeEventListener("offline", changed);
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = message.trim();
    if (!text || sending || !online) return;
    setState("sending");
    setError("");
    try {
      // Reuse a submission ID only while retrying the very same message.
      if (
        attempt.current?.message !== text ||
        attempt.current.category !== category
      ) {
        attempt.current = { id: crypto.randomUUID(), category, message: text };
      }
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        referrerPolicy: "origin",
        redirect: "error",
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify(attempt.current),
      });
      if (response.status === 429) {
        setError("The inbox is busy. Please try again in a minute.");
        setState("draft");
        return;
      }
      if (!response.ok || (await response.json())?.received !== true)
        throw Error();
      setState("sent");
      onSent();
    } catch {
      setState("draft");
      setError(
        "We couldn’t confirm delivery. Your message is still here. Please try again.",
      );
    }
  }

  return (
    <Dialog title="Share feedback" close={close}>
      {state === "sent" ? (
        <div className="feedback-thanks">
          <Check size={32} />
          <h3 role="status">Thanks for helping improve Hallofox!</h3>
          <p>We received your feedback.</p>
          <button autoFocus className="primary" onClick={close}>
            Done
          </button>
        </div>
      ) : (
        <form className="feedback-form" onSubmit={submit}>
          <fieldset disabled={sending}>
            <legend>What’s on your mind?</legend>
            <div>
              {(Object.keys(topics) as Suggestion["category"][]).map(
                (topic) => (
                  <label key={topic}>
                    <input
                      type="radio"
                      name="category"
                      value={topic}
                      checked={category === topic}
                      onChange={() => select(topic)}
                    />
                    {topics[topic]}
                  </label>
                ),
              )}
            </div>
          </fieldset>
          <div>
            <label htmlFor="feedback-message">{prompts[category]}</label>
            <textarea
              id="feedback-message"
              rows={4}
              maxLength={messageLimit}
              required
              readOnly={sending}
              value={message}
              aria-describedby="feedback-privacy"
              onChange={(event) => edit(event.target.value)}
            />
            <span className="feedback-count">
              {message.length} / {messageLimit}
            </span>
          </div>
          <p id="feedback-privacy">
            This goes privately to the Hallofox team without your account or
            progress. Please leave out personal details.
          </p>
          {!online ? (
            <p className="notice" role="status">
              You’re offline. Keep this form open and send when you reconnect.
            </p>
          ) : (
            error && (
              <p role="alert" className="notice">
                {error}
              </p>
            )
          )}
          <button
            className="primary"
            disabled={!message.trim() || sending || !online}
          >
            {sending ? "Sending…" : "Send feedback"} <Send size={17} />
          </button>
        </form>
      )}
    </Dialog>
  );
}
