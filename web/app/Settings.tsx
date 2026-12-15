import { useState, useRef, useEffect, type ReactNode } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Check, Cloud, Download, Upload, X } from "lucide-react";
import { levels, type Level } from "./course";
import {
  decodeBackup,
  encodeBackup,
  freshUser,
  loadUser,
  validName,
  type User,
} from "./storage";
import { merge, sameUser } from "./merge";
import { totalXP } from "./study";
import {
  continueWithGoogle,
  type Connection,
  type Profile,
} from "./useProfile";
import Reminders from "./Reminders";

export type Panel = "levels" | "goal" | "account" | "backup" | "reminders";

function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="settings"
      aria-labelledby="modal-heading"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="section-title">
        <h2 id="modal-heading">{title}</h2>
        <button className="plain" aria-label="Close" onClick={close}>
          <X size={23} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

function download(u: User) {
  const file = new Blob([encodeBackup(u)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download =
    "Hallofox-" + new Date().toISOString().slice(0, 10) + ".backup.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function Summary({ user }: { user: User }) {
  return (
    <p>
      {user.name} · {user.level} · {user.done.length} lessons ·{" "}
      {user.saved.length} saved · {totalXP(user)} XP
    </p>
  );
}

function Backups({
  profile,
  accountId,
}: {
  profile: Profile;
  accountId?: string;
}) {
  const { user, update } = profile;
  const [preview, setPreview] = useState<User>();
  const [note, setNote] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const guest = accountId ? loadUser().user : undefined;
  async function read(input: HTMLInputElement) {
    const source = input.files?.[0];
    input.value = "";
    setNote("");
    setPreview(undefined);
    if (!source) return;
    try {
      if (source.size > 2 * 1024 * 1024) throw Error();
      setPreview(decodeBackup(await source.text()));
    } catch {
      setNote("Invalid backup. Your current progress is unchanged.");
    }
  }
  function restore() {
    if (!preview) return;
    update(() =>
      accountId ? merge(freshUser(), preview, user).user : preview,
    );
    setPreview(undefined);
    setNote("Backup applied. Check the save status above.");
  }
  return (
    <div className="stack">
      <h3>Progress and backups</h3>
      <Summary user={user} />
      <p>
        Save a private copy of your progress before switching devices or
        clearing browser data. Your recordings and sign-in details stay out of
        the file.
      </p>
      <button className="primary" onClick={() => download(user)}>
        <Download size={18} />
        Export progress
      </button>
      <input
        ref={file}
        type="file"
        hidden
        accept=".json,application/json"
        aria-label="Backup file"
        onChange={(e) => void read(e.target)}
      />
      <button className="secondary" onClick={() => file.current?.click()}>
        <Upload size={18} />
        Import progress
      </button>
      {guest && !sameUser(guest, freshUser()) && (
        <button
          className="secondary"
          onClick={() => {
            setPreview(guest);
            setNote("");
          }}
        >
          Import device-only progress
        </button>
      )}
      {preview && (
        <section className="stack preview">
          <h3>Review import</h3>
          <Summary user={preview} />
          <p>
            {accountId
              ? "Combine lessons, bookmarks and XP with this account. Imported preferences and unfinished steps take priority."
              : "This replaces progress on this device. Export your current copy first if you want to keep both."}
          </p>
          <button className="primary" onClick={restore}>
            {accountId ? "Merge progress" : "Restore backup"}
          </button>
          <button onClick={() => setPreview(undefined)}>Cancel</button>
        </section>
      )}
      <p role="status">{note}</p>
    </div>
  );
}

function GoogleSignIn({ client }: { client: SupabaseClient }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button
        className="google-signin"
        onClick={() => {
          setFailed(false);
          void continueWithGoogle(client).catch(() => setFailed(true));
        }}
      >
        <img src="/assets/google-account.png" width={40} height={40} alt="" />
        Continue with Google
      </button>
      {failed && (
        <p role="alert">
          Couldn’t start Google sign-in. Check your connection and try again.
        </p>
      )}
    </>
  );
}

function Account({
  profile,
  connection,
  close,
}: {
  profile: Profile;
  connection: Connection;
  close: () => void;
}) {
  const { user, update, status, sync, collision } = profile;
  const { client, accountId } = connection;
  const [name, setName] = useState(user.name);
  const [message, setMessage] = useState("");
  async function signOut() {
    if (!client || !accountId) return;
    if (
      status !== "Synced" &&
      !confirm(
        "Some changes may be unsynced. Export a backup before signing out. Sign out anyway?",
      )
    )
      return;
    try {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch {
      setMessage(
        "Account service unavailable. Please reconnect and try again.",
      );
    }
  }
  const nameForm = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!validName(name.trim())) {
          setMessage(
            "Enter up to 24 letters, numbers, spaces or name punctuation.",
          );
          return;
        }
        update((u) => ({ ...u, name: name.trim() }));
        close();
      }}
    >
      <label htmlFor="name">
        {client && !accountId ? "First name on this device" : "First name"}
      </label>
      <input
        id="name"
        required
        maxLength={24}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <button className="primary">Save changes</button>
    </form>
  );
  return (
    <div className="stack">
      {client && !accountId ? (
        <>
          <h3>Sign in or create an account</h3>
          <p>
            Your first sign-in creates your account. Then you can pick up where
            you left off on any device.
          </p>
          <GoogleSignIn client={client} />
          <p>
            Already studied on this device? Import your progress from Backups
            after signing in.
          </p>
          <details className="guest-profile">
            <summary>Edit guest profile</summary>
            {nameForm}
          </details>
        </>
      ) : (
        nameForm
      )}
      {client && accountId && (
        <>
          <h3 className="mt-2">Account and sync</h3>
          {connection.email && (
            <p className="break-all">
              Signed in as <bdi>{connection.email}</bdi>
            </p>
          )}
          <p>
            {status === "Account restricted"
              ? "Cloud sync is unavailable for this account. Export a backup before signing out."
              : "Use Backups to import your device-only progress. On shared devices, use separate browser profiles for privacy."}
          </p>
          {collision ? (
            <div className="stack preview">
              <strong>Choose which changes to keep</strong>
              <p>Different values for {collision.fields.join(", ")}.</p>
              <b>On this device</b>
              <Summary user={user} />
              <b>Cloud copy</b>
              <Summary user={collision.remote} />
              <button className="secondary" onClick={() => void sync("local")}>
                Prefer this device
              </button>
              <button className="secondary" onClick={() => void sync("remote")}>
                Prefer cloud copy
              </button>
            </div>
          ) : (
            <button
              className="secondary"
              disabled={status === "Syncing…"}
              onClick={() => void sync()}
            >
              <Cloud size={18} />
              Sync now
            </button>
          )}
          <button className="secondary" onClick={() => void signOut()}>
            Sign out
          </button>
        </>
      )}
      {!client && (
        <>
          <h3 className="mt-2">Account and sync</h3>
          <p>
            This edition saves to this browser. Use Backups to move your
            progress between devices.
          </p>
        </>
      )}
      {message && <p role="alert">{message}</p>}
    </div>
  );
}

type Props = {
  panel: Panel;
  close: () => void;
  choose: (level: Level) => void;
  profile: Profile;
  connection: Connection;
  offline: boolean;
};
export default function Settings({
  panel,
  close,
  choose,
  profile,
  connection,
  offline,
}: Props) {
  const { user, update } = profile;
  const [tab, setTab] = useState(panel);
  if (panel === "levels")
    return (
      <Dialog title="Choose your German level" close={close}>
        {(Object.keys(levels) as Level[]).map((level) => (
          <button
            key={level}
            className={"option " + (user.level === level ? "chosen" : "")}
            onClick={() => choose(level)}
          >
            <b>{level}</b>
            {levels[level]} {level === user.level && <Check size={18} />}
          </button>
        ))}
      </Dialog>
    );
  if (panel === "goal")
    return (
      <Dialog title="Set your daily goal" close={close}>
        <p>Earn 10 XP for each lesson or practice session you finish.</p>
        {[10, 20, 30, 50].map((x) => (
          <button
            key={x}
            className={"option " + (x === user.goal ? "chosen" : "")}
            onClick={() => {
              update((u) => ({ ...u, goal: x }));
              close();
            }}
          >
            {x} XP · {x / 10} session{x === 10 ? "" : "s"}{" "}
            {x === user.goal && <Check size={16} />}
          </button>
        ))}
      </Dialog>
    );
  return (
    <Dialog title="Your profile" close={close}>
      <p className="save-status" role="status">
        {profile.error ?? profile.status}
        {offline && " · Available offline"}
      </p>
      <div className="tabs settings-tabs">
        {(
          [
            ["account", "Profile"],
            ["backup", "Backups"],
            ["reminders", "Reminders"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
            className={tab === id ? "chosen" : ""}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "account" ? (
        <Account profile={profile} connection={connection} close={close} />
      ) : tab === "backup" ? (
        <Backups profile={profile} accountId={connection.accountId} />
      ) : connection.client && connection.accountId ? (
        <Reminders client={connection.client} userId={connection.accountId} />
      ) : (
        <div className="stack">
          <h3>Study reminders</h3>
          <p>
            {connection.client
              ? "Sign in or create an account to set a reminder for your phone or email."
              : "Reminders are off in this device-only edition. They require a configured online account and scheduler."}
          </p>
          {connection.client && <GoogleSignIn client={connection.client} />}
        </div>
      )}
    </Dialog>
  );
}
