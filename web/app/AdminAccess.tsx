import { useEffect, useState, type ReactNode } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ArrowRight, RefreshCw, ShieldCheck } from "lucide-react";

export type Role = "owner" | "admin";
export async function request(client: SupabaseClient, body: object) {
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

export class AccessError extends Error {}
export class InvalidInput extends Error {}
export class Conflict extends Error {}

export function AdminAccess({
  client,
  children,
}: {
  client: SupabaseClient;
  children?: (role: Role) => ReactNode;
}) {
  const [role, setRole] = useState<Role | null>();
  const [failure, setFailure] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    request(client, { action: "access" })
      .then(({ role }) => {
        if (active) setRole(role === "owner" || role === "admin" ? role : null);
      })
      .catch((error) => {
        if (!active || (!children && !navigator.onLine)) return;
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
  if (children) {
    if (role === undefined) return <p role="status">Checking access…</p>;
    if (!role)
      return (
        <p role="status">
          Admin access required. Ask the owner to grant access to your Google
          account.
        </p>
      );
    return children(role);
  }
  if (!role) return null;
  return (
    <a className="admin-entry secondary" href="/admin">
      <ShieldCheck size={20} /> Admin dashboard <ArrowRight size={18} />
    </a>
  );
}
