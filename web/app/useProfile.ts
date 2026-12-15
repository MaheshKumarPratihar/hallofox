"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  freshUser,
  decodeBackup,
  loadUser,
  saveUser,
  setRevision,
  getRevision,
  type User,
} from "./storage";
import { merge, sameUser } from "./merge";

export type Connection = { client?: SupabaseClient; accountId?: string };

export function useConnection() {
  const [connection, setConnection] = useState<Connection>();
  const [offline, setOffline] = useState(false);
  const [warning, setWarning] = useState("");
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (location.protocol === "file:") {
      setConnection({});
      setOffline(true);
      return;
    }
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then(() => setOffline(true))
        .catch(() =>
          setWarning(
            "Offline files unavailable. Reconnect and reload to try again.",
          ),
        );
    }
    if (!url || !key) {
      setConnection({});
      return;
    }
    try {
      if (!key.startsWith("sb_publishable_"))
        throw Error("Invalid configuration");
      const client = createClient(url, key, {
        auth: { flowType: "pkce", detectSessionInUrl: true },
      });
      const {
        data: { subscription },
      } = client.auth.onAuthStateChange((event, session) => {
        if (
          event === "INITIAL_SESSION" ||
          event === "SIGNED_IN" ||
          event === "SIGNED_OUT"
        ) {
          setConnection({ client, accountId: session?.user.id });
        }
      });
      // The network must never be required to reach local lessons.
      const timeout = window.setTimeout(
        () => setConnection((c) => c ?? { client }),
        5500,
      );
      return () => {
        clearTimeout(timeout);
        subscription.unsubscribe();
      };
    } catch {
      setWarning(
        "Account setup is incomplete. You can still study on this device.",
      );
      setConnection({});
    }
  }, []);
  return { connection, offline, warning };
}

type Decision = "local" | "remote";
type Collision = { fields: string[]; remote: User; revision: number };
type Status =
  | "Saved on device"
  | "Sync pending"
  | "Syncing…"
  | "Synced"
  | "Review changes"
  | "Account restricted";
const baseKey = (id: string) => "hallofox-v2:base:" + id;
function lastSynced(id: string): User {
  const data = localStorage.getItem(baseKey(id));
  return data ? decodeBackup(data) : freshUser();
}

// Synchronise one profile at a time. Saving locally never waits on the network.
export function useProfile({ accountId: id, client }: Connection) {
  const [loaded] = useState(() => loadUser(id));
  const [user, setUser] = useState(loaded.user);
  const [error, setError] = useState(loaded.warning);
  const [status, setStatus] = useState<Status>(
    id ? "Sync pending" : "Saved on device",
  );
  const [collision, setCollision] = useState<Collision>();
  const current = useRef(user);
  const alive = useRef(false);
  const busy = useRef(false);
  const timer = useRef<number>(undefined);
  const syncRef = useRef<() => void>(() => {});

  const persist = useCallback(
    (u: User) => {
      current.current = u;
      setUser(u);
      const saved = saveUser(u, id);
      setError(
        saved
          ? undefined
          : "Changes are in memory. Export a backup before closing this page.",
      );
      return saved;
    },
    [id],
  );

  const queue = useCallback(() => {
    if (!id) return;
    setStatus("Sync pending");
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => syncRef.current(), 850);
  }, [id]);

  const update = useCallback(
    (change: (u: User) => User) => {
      const next = change(current.current);
      if (next === current.current) return;
      persist(next);
      queue();
    },
    [persist, queue],
  );

  const sync = useCallback(
    async (preference?: Decision) => {
      if (!client || !id || busy.current || !alive.current) return;
      if (!navigator.onLine) {
        setStatus("Sync pending");
        return;
      }
      busy.current = true;
      setStatus("Syncing…");
      try {
        const { data: row, error } = await client
          .from("progress")
          .select("data,revision")
          .eq("user_id", id)
          .maybeSingle();
        if (!alive.current) return;
        if (error) throw error;
        const revision: number = row?.revision ?? 0;
        const remote = row
          ? decodeBackup(JSON.stringify(row.data))
          : freshUser();
        const snapshot = current.current;
        const previous = lastSynced(id);
        const applyPreference =
          collision?.revision === revision ? preference : undefined;
        const result = merge(previous, snapshot, remote, applyPreference);
        if (
          (result.conflicts.length && !applyPreference) ||
          (!row && getRevision(id) > 0 && !applyPreference)
        ) {
          setCollision({
            fields: result.conflicts.length
              ? result.conflicts
              : ["Missing cloud copy"],
            remote,
            revision,
          });
          setStatus("Review changes");
          return;
        }
        setCollision(undefined);
        let next = result.user;
        if (!row && applyPreference)
          next = applyPreference === "local" ? snapshot : remote;
        const changed = !row || !sameUser(next, remote);
        if (changed) {
          const payload = { data: next, revision: revision + 1 };
          const request = row
            ? client
                .from("progress")
                .update(payload)
                .eq("user_id", id)
                .eq("revision", revision)
            : client.from("progress").insert({ ...payload, user_id: id });
          const { data, error: problem } = await request
            .select("revision")
            .maybeSingle();
          if (!alive.current) return;
          if (problem?.code === "42501") {
            setStatus("Account restricted");
            return;
          }
          if (problem?.code === "23505" || (!problem && !data)) {
            queue();
            return;
          }
          if (problem) throw problem;
        }
        // If the user made another edit in flight, leave it in place. The next
        // pass will merge the new snapshot against the same common ancestor.
        if (current.current !== snapshot) {
          queue();
          return;
        }
        if (!sameUser(next, snapshot) && !persist(next))
          throw Error("Cannot save");
        if (!saveUser(next, id)) throw Error("Cannot save");
        localStorage.setItem(baseKey(id), JSON.stringify(next));
        setRevision(id, revision + Number(changed));
        setStatus("Synced");
      } catch {
        if (alive.current) setStatus("Sync pending");
      } finally {
        busy.current = false;
      }
    },
    [client, id, queue, persist, collision],
  );

  useEffect(() => {
    syncRef.current = sync;
  }, [sync]);
  useEffect(() => {
    alive.current = true;
    const refresh = () => syncRef.current();
    if (id) {
      refresh();
      window.addEventListener("online", refresh);
      window.addEventListener("focus", refresh);
    }
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [id]);

  return { user, update, status, error, collision, sync };
}

export type Profile = ReturnType<typeof useProfile>;
