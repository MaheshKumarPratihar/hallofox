import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ArrowRight,
  Inbox,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import Dialog from "./Dialog";
import {
  pageSize,
  statuses,
  topics,
  type Status,
  type Suggestion,
} from "./suggestions";
import "./admin.css";

export type Role = "owner" | "admin";
type Item = Suggestion & { status: Status; created_at: string };
type Member = { email: string; active: number };
type View = { items: Item[]; more: boolean } | { members: Member[] };
type Change =
  | { action: "status"; id: string; previous: Status; status: Status }
  | { action: "grant" | "revoke"; email: string };

async function request(client: SupabaseClient, body: object) {
  const {
    data: { session },
  } = await client.auth.getSession();
  if (!session) throw new Error("Sign in again to check access.");
  const response = await fetch("/api/admin", {
    method: "POST",
    credentials: "omit",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + session.access_token,
    },
    body: JSON.stringify(body),
  });
  if (response.status === 401 || response.status === 403)
    throw new AccessError();
  if (response.status === 400) throw new InvalidInput();
  if (response.status === 409) throw new Conflict();
  if (!response.ok) throw new Error();
  return response.json();
}

class AccessError extends Error {}
class InvalidInput extends Error {}
class Conflict extends Error {}

export function AdminEntry({
  client,
  open,
}: {
  client: SupabaseClient;
  open: (role: Role) => void;
}) {
  const [role, setRole] = useState<Role>();
  const [failure, setFailure] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    request(client, { action: "access" })
      .then(({ role }) => {
        if (active && (role === "owner" || role === "admin")) setRole(role);
      })
      .catch((error) => {
        if (!active || !navigator.onLine) return;
        setFailure(
          error instanceof AccessError
            ? "Couldn’t verify your Google sign-in. If this continues, sign in again."
            : "Couldn’t check account permissions. Please try again.",
        );
      });
    return () => {
      active = false;
    };
  }, [client, attempt]);
  if (failure)
    return (
      <div className="stack">
        <p role="status">{failure}</p>
        <button
          className="secondary"
          onClick={() => {
            setFailure("");
            retry((n) => n + 1);
          }}
        >
          <RefreshCw size={17} /> Retry permission check
        </button>
      </div>
    );
  if (!role) return null;
  return (
    <button className="admin-entry secondary" onClick={() => open(role)}>
      <ShieldCheck size={20} /> Admin dashboard <ArrowRight size={18} />
    </button>
  );
}

const label = (s: string) => s[0].toUpperCase() + s.slice(1);

export function AdminDashboard({
  role,
  client,
  close,
}: {
  role: Role;
  client: SupabaseClient;
  close: () => void;
}) {
  const [manage, setManage] = useState(false);
  const [filter, setFilter] = useState("all");
  const [offset, setOffset] = useState(0);
  const [view, setView] = useState<View>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const sequence = useRef(0);

  const refresh = useCallback(
    async (change?: Change) => {
      const current = ++sequence.current;
      setBusy(true);
      setError("");
      if (change) setNotice("");
      try {
        if (change) {
          const receipt = await request(client, change);
          if (!receipt.saved) throw new Error();
          if (current !== sequence.current) return;
          if (change.action === "grant") setEmail("");
          setNotice(
            change.action === "grant"
              ? "Admin access granted."
              : change.action === "revoke"
                ? "Admin access revoked."
                : "Status updated.",
          );
        }
        const result = await request(
          client,
          manage
            ? { action: "members" }
            : { action: "list", status: filter, offset },
        );
        if (current !== sequence.current) return;
        if (!Array.isArray(manage ? result.members : result.items))
          throw new Error();
        if (!manage && offset > 0 && !result.items.length) {
          setOffset(offset - pageSize);
          return;
        }
        setView(result);
      } catch (e) {
        if (current !== sequence.current) return;
        if (e instanceof InvalidInput && change?.action === "grant") {
          setError(
            "Enter another person’s Google email. The owner already has access.",
          );
          return;
        }
        setView(undefined);
        setError(
          e instanceof AccessError
            ? "Access unavailable. Check your Google account or ask the owner."
            : e instanceof Conflict
              ? "Another admin changed this item. Refresh to see the latest status."
              : "Couldn’t verify the latest data. Check your connection and refresh before retrying.",
        );
      } finally {
        if (current === sequence.current) setBusy(false);
      }
    },
    [client, manage, filter, offset],
  );

  useEffect(() => {
    setView(undefined);
    setNotice("");
    void refresh();
    return () => {
      sequence.current++;
    };
  }, [refresh]);

  useEffect(() => {
    const recheck = () => {
      if (document.hidden || !navigator.onLine) {
        sequence.current++;
        setView(undefined);
        setBusy(false);
        setError("Reconnect to view the dashboard.");
      } else void refresh();
    };
    const timer = window.setInterval(() => {
      if (!busy && !document.hidden && navigator.onLine) void refresh();
    }, 60000);
    document.addEventListener("visibilitychange", recheck);
    window.addEventListener("offline", recheck);
    window.addEventListener("online", recheck);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", recheck);
      window.removeEventListener("offline", recheck);
      window.removeEventListener("online", recheck);
    };
  }, [refresh, busy]);

  function access(action: "grant" | "revoke", address: string) {
    const email = address.trim().toLowerCase();
    const prompt =
      action === "grant"
        ? `Allow ${email} to read all visitor feedback and change its status?`
        : `Remove admin access for ${email}?`;
    if (confirm(prompt)) void refresh({ action, email });
  }

  return (
    <Dialog title="Admin dashboard" className="admin-dialog" close={close}>
      <div className="admin-tools">
        <button
          disabled={busy}
          aria-pressed={!manage}
          onClick={() => setManage(false)}
        >
          <Inbox size={18} /> Feedback
        </button>
        {role === "owner" && (
          <button
            disabled={busy}
            aria-pressed={manage}
            onClick={() => setManage(true)}
          >
            <ShieldCheck size={18} /> Admin access
          </button>
        )}
        <button
          disabled={busy}
          aria-label="Refresh dashboard"
          title="Refresh dashboard"
          onClick={() => {
            setNotice("");
            void refresh();
          }}
        >
          <RefreshCw size={18} />
        </button>
      </div>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <div role="status" className="admin-notice">
        {busy ? "Updating…" : notice}
      </div>
      {!manage && (
        <>
          <div
            className="admin-filter"
            aria-label="Filter by status"
            role="group"
          >
            {["all", ...statuses].map((s) => (
              <button
                key={s}
                disabled={busy}
                aria-pressed={filter === s}
                onClick={() => {
                  setOffset(0);
                  setFilter(s);
                }}
              >
                {label(s)}
              </button>
            ))}
          </div>
          {view && "items" in view && (
            <>
              {!view.items.length && (
                <p className="admin-empty">
                  {filter === "all"
                    ? "No feedback yet. New suggestions will appear here."
                    : "No feedback with this status."}
                </p>
              )}
              {view.items.map((row, i) => (
                <article key={row.id} className="admin-item">
                  <div>
                    <div className="admin-meta">
                      <strong>{topics[row.category]}</strong>
                      <time>
                        {new Date(
                          row.created_at.replace(" ", "T") + "Z",
                        ).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </time>
                    </div>
                    <p dir="auto">{row.message}</p>
                  </div>
                  <select
                    aria-label={`Status of feedback ${offset + i + 1}`}
                    disabled={busy}
                    value={row.status}
                    data-status={row.status}
                    onChange={(event) =>
                      void refresh({
                        action: "status",
                        id: row.id,
                        previous: row.status,
                        status: event.target.value as Status,
                      })
                    }
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s}>
                        {label(s)}
                      </option>
                    ))}
                  </select>
                </article>
              ))}
              {(offset > 0 || view.more) && (
                <div className="admin-pages">
                  <button
                    className="secondary"
                    disabled={busy || !offset}
                    onClick={() => setOffset(offset - pageSize)}
                  >
                    Previous
                  </button>
                  Page {offset / pageSize + 1}
                  <button
                    className="secondary"
                    disabled={busy || !view.more}
                    onClick={() => setOffset(offset + pageSize)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
      {manage && role === "owner" && view && "members" in view && (
        <>
          <h3>Give admin access</h3>
          <p>
            Admins can read all feedback and change its status. Only you can
            manage access.
          </p>
          <form
            className="admin-grant"
            onSubmit={(event) => {
              event.preventDefault();
              access("grant", email);
            }}
          >
            <label htmlFor="admin-address">Google account email</label>
            <input
              id="admin-address"
              type="email"
              placeholder="name@example.com"
              required
              maxLength={254}
              disabled={busy}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <button className="primary" disabled={busy || !email.trim()}>
              <UserPlus size={18} /> Grant access
            </button>
          </form>
          <p>
            Ask them to sign in with that Google account and open their profile.
            No invitation email is sent.
          </p>
          <h3>Other admins</h3>
          {!view.members.length && <p>Only you have access.</p>}
          {view.members.map((member) => (
            <div key={member.email} className="admin-item">
              <div>
                <strong>{member.email}</strong>
                <p>{member.active ? "Active" : "Waiting for first access"}</p>
              </div>
              <button
                className="secondary"
                disabled={busy}
                aria-label={`Revoke access for ${member.email}`}
                onClick={() => access("revoke", member.email)}
              >
                Revoke
              </button>
            </div>
          ))}
        </>
      )}
    </Dialog>
  );
}
