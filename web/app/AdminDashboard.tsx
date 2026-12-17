"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Trash2, Inbox, RefreshCw, ShieldCheck, UserPlus } from "lucide-react";
import Dialog from "./Dialog";
import {
  pageSize,
  statuses,
  topics,
  type Status,
  type Suggestion,
} from "./suggestions";
import {
  AdminAccess,
  request,
  AccessError,
  InvalidInput,
  Conflict,
  type Role,
} from "./AdminAccess";
import { useConnection } from "./useProfile";

type Item = Suggestion & { status: Status; created_at: string };
type Member = { email: string; active: number };
type View = { items: Item[]; more: boolean } | { members: Member[] };
type Change =
  | { action: "delete"; id: string; previous: Status; created_at: string }
  | { action: "status"; id: string; previous: Status; status: Status }
  | { action: "grant" | "revoke"; email: string };

const confirmations = {
  grant: "Admin access granted.",
  revoke: "Admin access revoked.",
  status: "Status updated.",
  delete: "Feedback deleted.",
};
const label = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function AdminDashboard() {
  const { connection } = useConnection();
  if (!connection) return <p role="status">Opening Hallofox…</p>;
  const { client, accountId } = connection;
  if (!client || process.env.NEXT_PUBLIC_FEEDBACK_ENABLED !== "true")
    return <p>Administration is unavailable on this site.</p>;
  if (!accountId)
    return (
      <div className="stack admin-guest">
        <p>Sign in with the Google account that has admin access.</p>
        <a className="secondary" href="/?settings=account">
          Sign in to Hallofox
        </a>
      </div>
    );
  return (
    <AdminAccess key={accountId} client={client}>
      {(role) => <Dashboard client={client} role={role} />}
    </AdminAccess>
  );
}

function Dashboard({ role, client }: { role: Role; client: SupabaseClient }) {
  const [pendingDelete, setPendingDelete] = useState<Item>();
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
          setNotice(confirmations[change.action]);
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
              ? "This feedback changed or was deleted. Refresh to see the latest feedback."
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
        setPendingDelete(undefined);
        setError("Reconnect to view the dashboard.");
      } else void refresh();
    };
    const timer = window.setInterval(() => {
      if (!busy && !pendingDelete && !document.hidden && navigator.onLine)
        void refresh();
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
  }, [refresh, busy, pendingDelete]);

  function access(action: "grant" | "revoke", address: string) {
    const email = address.trim().toLowerCase();
    const prompt =
      action === "grant"
        ? `Allow ${email} to read, change the status of, and permanently delete visitor feedback?`
        : `Remove admin access for ${email}?`;
    if (confirm(prompt)) void refresh({ action, email });
  }

  return (
    <>
      <div className="admin-tools">
        <button
          disabled={busy}
          aria-pressed={!manage}
          onClick={() => {
            setNotice("");
            setManage(false);
          }}
        >
          <Inbox size={18} /> Feedback
        </button>
        {role === "owner" && (
          <button
            disabled={busy}
            aria-pressed={manage}
            onClick={() => {
              setNotice("");
              setManage(true);
            }}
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
                  setNotice("");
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
                  <div className="admin-actions">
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
                    <button
                      disabled={busy}
                      className="admin-delete"
                      aria-label={`Delete feedback ${offset + i + 1}`}
                      onClick={() => setPendingDelete(row)}
                    >
                      <Trash2 size={17} /> Delete
                    </button>
                  </div>
                </article>
              ))}
              {(offset > 0 || view.more) && (
                <div className="admin-pages">
                  <button
                    className="secondary"
                    disabled={busy || !offset}
                    onClick={() => {
                      setNotice("");
                      setOffset(offset - pageSize);
                      window.scrollTo(0, 0);
                    }}
                  >
                    Previous
                  </button>
                  Page {offset / pageSize + 1}
                  <button
                    className="secondary"
                    disabled={busy || !view.more}
                    onClick={() => {
                      setNotice("");
                      setOffset(offset + pageSize);
                      window.scrollTo(0, 0);
                    }}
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
          <h2>Give admin access</h2>
          <p>
            Admins can read all feedback, change its status and permanently
            delete messages. Only you can manage access.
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
          <h2>Other admins</h2>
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
      {pendingDelete && (
        <Dialog
          title="Delete feedback?"
          close={() => setPendingDelete(undefined)}
          className="admin-confirm"
        >
          <p>
            This will permanently delete the following message. You can’t undo
            this action.
          </p>
          <blockquote dir="auto">{pendingDelete.message}</blockquote>
          <div className="admin-actions">
            <button
              className="secondary"
              onClick={() => setPendingDelete(undefined)}
            >
              Cancel
            </button>
            <button
              className="secondary admin-danger"
              disabled={busy}
              onClick={() => {
                const { id, created_at, status } = pendingDelete;
                setPendingDelete(undefined);
                void refresh({
                  action: "delete",
                  id,
                  created_at,
                  previous: status,
                });
              }}
            >
              Delete feedback
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
