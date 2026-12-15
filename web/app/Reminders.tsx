"use client";

import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import "./reminders.css";

type Channel = "off" | "email" | "push";
type Settings = {
  channel: Channel;
  weekdays: number[];
  minute_of_day: number;
  time_zone: string;
  paused: boolean;
};

const defaults: Settings = {
  channel: "off",
  weekdays: [1, 2, 3, 4, 5],
  minute_of_day: 19 * 60,
  time_zone: "UTC",
  paused: false,
};
const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (n: number) => String(n).padStart(2, "0");

function supportsPush() {
  return (
    window.isSecureContext &&
    "Notification" in window &&
    "PushManager" in window &&
    "serviceWorker" in navigator
  );
}

async function enablePush() {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (
    !supportsPush() ||
    !key ||
    (await Notification.requestPermission()) !== "granted"
  ) {
    throw new Error("Permission unavailable");
  }
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration?.active) throw new Error("No service worker");
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  });
}

async function unsubscribeLocally(endpoint: string) {
  if (!supportsPush()) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  // A different learner may have signed in on this browser.
  if (subscription?.endpoint === endpoint) await subscription.unsubscribe();
}

type Props = { client: SupabaseClient; userId: string };

export default function Reminders(props: Props) {
  // A changed identity always starts with an empty form and its own read.
  return <ReminderForm key={props.userId} {...props} />;
}

function ReminderForm({ client, userId }: Props) {
  const [stored, setStored] = useState<Settings>(defaults);
  const [phone, setPhone] = useState<string | null>(null);
  const [draft, setDraft] = useState<Settings>(defaults);
  const [status, setStatus] = useState<
    "loading" | "unavailable" | "saving" | "ready"
  >("loading");
  const [message, setMessage] = useState("");
  const [canPush, setCanPush] = useState(false);
  const [zones, setZones] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    setCanPush(
      supportsPush() && Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY),
    );
    if (Intl.supportedValuesOf) setZones(Intl.supportedValuesOf("timeZone"));
    const load = async () => {
      const { data, error } = await client
        .from("reminders")
        .select(
          "channel,weekdays,minute_of_day,time_zone,paused,endpoint:subscription->>endpoint",
        )
        .eq("user_id", userId)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        setStatus("unavailable");
        return;
      }
      const { endpoint, ...initial } = data ?? {
        ...defaults,
        endpoint: null,
        time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      };
      setPhone(endpoint);
      setStored(initial);
      setDraft(initial);
      setStatus("ready");
    };
    void load().catch(() => {
      if (!cancelled) setStatus("unavailable");
    });
    return () => {
      cancelled = true;
    };
  }, [client, userId]);

  function change(part: Partial<Settings>) {
    setDraft({ ...draft, ...part });
    setMessage("");
  }

  async function save(action: "save" | "pause" | "resume") {
    setStatus("saving");
    setMessage("");
    const next =
      action === "save"
        ? { ...draft, paused: false }
        : { ...stored, paused: action === "pause" };
    let permissionFailed = false;
    let nextPhone = phone;
    try {
      if (action !== "save") {
        const { error } = await client
          .from("reminders")
          .update({ paused: next.paused })
          .eq("user_id", userId)
          .eq("channel", next.channel)
          .select("channel")
          .single();
        if (error) throw error;
      } else if (next.channel === "off") {
        nextPhone = null;
        const { error } = await client
          .from("reminders")
          .delete()
          .eq("user_id", userId)
          .select("user_id")
          .single();
        if (error) throw error;
      } else {
        let subscription = null;
        if (next.channel === "push") {
          permissionFailed = true;
          subscription = (await enablePush()).toJSON();
          permissionFailed = false;
        }
        nextPhone = subscription?.endpoint ?? null;
        const { error } = await client
          .from("reminders")
          .upsert({
            ...next,
            user_id: userId,
            subscription,
            preference_id: crypto.randomUUID(),
          })
          .select("channel")
          .single();
        if (error?.code === "23505" && next.channel === "push") {
          setMessage(
            "This browser already receives reminders for another account. Use a separate browser profile or device.",
          );
          return;
        }
        if (error) throw error;
      }
      setDraft(next);
      setStored(next);
      setPhone(nextPhone);
      setMessage(
        next.channel === "off"
          ? "Reminders turned off."
          : next.paused
            ? "Reminders paused."
            : "Schedule saved. Delivery requires the cloud reminder job.",
      );
      if (phone && next.channel !== "push") {
        await unsubscribeLocally(phone).catch(() =>
          setMessage(
            "Schedule saved. You can also clear this site’s notification permission in your browser.",
          ),
        );
      }
    } catch {
      setMessage(
        permissionFailed
          ? "Notifications unavailable. Allow them in browser settings or choose email."
          : "Couldn’t confirm the change. Check your connection and reload to see the saved schedule.",
      );
    } finally {
      setStatus("ready");
    }
  }

  const disabled = status !== "ready";
  const active = stored.channel !== "off";
  const invalid =
    draft.channel !== "off" &&
    (!draft.weekdays.length ||
      !draft.time_zone ||
      draft.minute_of_day < 0 ||
      (draft.channel === "push" && !canPush));
  const minutes = draft.minute_of_day;
  return (
    <section className="reminders" id="reminders">
      <h3>Daily reminder</h3>
      {status === "loading" ? (
        <p>Loading schedule…</p>
      ) : status === "unavailable" ? (
        <p>
          Schedule unavailable. Check your connection and cloud setup. Lessons
          still work offline.
        </p>
      ) : (
        <>
          <p>
            {!active
              ? "Off"
              : (stored.channel === "push" ? "Phone notification" : "Email") +
                (stored.paused ? " · paused" : " · scheduled")}
          </p>
          <fieldset disabled={disabled}>
            <legend>Delivery</legend>
            {(["off", "push", "email"] as const).map((channel) => (
              <label key={channel}>
                <input
                  type="radio"
                  name="reminder"
                  checked={draft.channel === channel}
                  onChange={() => change({ channel })}
                />
                {
                  { off: "Off", push: "Phone notification", email: "Email" }[
                    channel
                  ]
                }
              </label>
            ))}
          </fieldset>
          {draft.channel !== "off" && (
            <>
              <p>
                {draft.channel === "push"
                  ? canPush
                    ? "Use your own phone or browser profile. This replaces your previous device. Turn reminders off before sharing a device."
                    : "Push needs a configured key and a supported HTTPS browser. On iPhone, open the app from the Home Screen. Email is also available."
                  : "Reminders go to your verified Google email. The site operator’s Google account sends them and can see your address and lesson title."}
              </p>
              <fieldset disabled={disabled}>
                <legend>Study days</legend>
                {labels.map((label, i) => (
                  <label key={label}>
                    <input
                      type="checkbox"
                      checked={draft.weekdays.includes(i + 1)}
                      onChange={(e) =>
                        change({
                          weekdays: e.target.checked
                            ? [...draft.weekdays, i + 1]
                            : draft.weekdays.filter((day) => day !== i + 1),
                        })
                      }
                    />
                    {label}
                  </label>
                ))}
              </fieldset>
              <div className="reminder-time">
                <label>
                  Around
                  <input
                    type="time"
                    disabled={disabled}
                    value={
                      minutes < 0
                        ? ""
                        : pad(Math.floor(minutes / 60)) +
                          ":" +
                          pad(minutes % 60)
                    }
                    onChange={(e) =>
                      change({
                        minute_of_day: e.target.value
                          ? e.target.valueAsNumber / 60000
                          : -1,
                      })
                    }
                  />
                </label>
                <label>
                  Time zone
                  <input
                    list="reminder-zones"
                    disabled={disabled}
                    maxLength={64}
                    value={draft.time_zone}
                    onChange={(e) => change({ time_zone: e.target.value })}
                  />
                  <datalist id="reminder-zones">
                    {zones.map((zone) => (
                      <option value={zone} key={zone} />
                    ))}
                  </datalist>
                </label>
              </div>
              <p>
                Skip the reminder after a completed session syncs. Offline study
                may still trigger a reminder.
              </p>
            </>
          )}
          <div className="reminder-actions">
            <button
              type="button"
              className="secondary"
              disabled={
                disabled || invalid || (!active && draft.channel === "off")
              }
              onClick={() => void save("save")}
            >
              {draft.channel === "off"
                ? "Turn off reminders"
                : "Enable reminders"}
            </button>
            {active && (
              <button
                type="button"
                className="secondary"
                disabled={disabled}
                onClick={() => void save(stored.paused ? "resume" : "pause")}
              >
                {stored.paused ? "Resume" : "Pause"}
              </button>
            )}
          </div>
          <p role="status">{status === "saving" ? "Saving…" : message}</p>
        </>
      )}
    </section>
  );
}
