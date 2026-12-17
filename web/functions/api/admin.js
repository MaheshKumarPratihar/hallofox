import { pageSize, statuses } from "../../app/suggestions.ts";
import { readBody } from "../../server/request.js";

function reply(status, data = {}) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Authorization" },
  });
}

// Verify the bearer with this project's Auth server on every request.
// Never authorize from editable user_metadata, a decoded JWT or the form.
async function actorFor(request, env) {
  const authorization = request.headers.get("Authorization");
  if (!/^Bearer \S+$/i.test(authorization ?? "")) return null;
  const response = await fetch(
    new URL("/auth/v1/user", env.NEXT_PUBLIC_SUPABASE_URL),
    {
      headers: {
        authorization,
        apikey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      },
      // Pages supports manual redirects on older compatibility dates. A 3xx
      // fails the response.ok check below without forwarding the bearer.
      redirect: "manual",
    },
  );
  if ([401, 403].includes(response.status)) return null;
  if (!response.ok) throw Error();
  const user = await response.json();
  const email = user.email?.toLowerCase();
  if (
    !user.id ||
    !email ||
    !user.email_confirmed_at ||
    user.is_anonymous ||
    !user.identities?.some(
      ({ provider, identity_data }) =>
        provider === "google" &&
        identity_data?.email_verified === true &&
        identity_data.email?.toLowerCase() === email,
    )
  )
    return null;
  return { id: user.id, email };
}

async function roleFor(db, { id, email }) {
  const member = await db
    .prepare("SELECT role, user_id FROM feedback_admins WHERE email = ?")
    .bind(email)
    .first();
  if (!member) return null;
  if (member.user_id) return member.user_id === id ? member.role : null;
  // An email grant becomes bound to the first matching verified account.
  const claimed = await db
    .prepare(
      `UPDATE feedback_admins SET user_id = ?
     WHERE email = ? AND (user_id IS NULL OR user_id = ?) RETURNING role`,
    )
    .bind(id, email, id)
    .first();
  return claimed?.role ?? null;
}

async function handle(db, actor, body) {
  const role = await roleFor(db, actor);
  if (body.action === "access") return reply(200, { role });
  if (!role) return reply(403);

  if (body.action === "list") {
    const { status, offset } = body;
    if (
      (status !== "all" && !statuses.includes(status)) ||
      !Number.isSafeInteger(offset) ||
      offset < 0
    )
      return reply(400);
    const { results } = await db
      .prepare(
        `SELECT id, created_at, category, message, status FROM feedback
       WHERE (? = 'all' OR status = ?)
       AND EXISTS (SELECT 1 FROM feedback_admins WHERE user_id = ?)
       ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      )
      .bind(status, status, actor.id, pageSize + 1, offset)
      .all();
    return reply(200, {
      items: results.slice(0, pageSize),
      more: results.length > pageSize,
    });
  }
  if (body.action === "status") {
    const { id, status, previous } = body;
    if (
      typeof id !== "string" ||
      !statuses.includes(status) ||
      !statuses.includes(previous)
    )
      return reply(400);
    const updated = await db
      .prepare(
        `UPDATE feedback SET status = ? WHERE id = ? AND status = ?
       AND EXISTS (SELECT 1 FROM feedback_admins WHERE user_id = ?)`,
      )
      .bind(status, id, previous, actor.id)
      .run();
    return updated.meta.changes === 1
      ? reply(200, { saved: true })
      : reply(409);
  }

  if (body.action === "delete") {
    const { id, previous, created_at } = body;
    if (
      typeof id !== "string" ||
      !id ||
      typeof created_at !== "string" ||
      !created_at ||
      !statuses.includes(previous)
    )
      return reply(400);
    // Check the confirmed row and current membership in the same write.
    const deleted = await db
      .prepare(
        `DELETE FROM feedback WHERE id = ? AND created_at = ? AND status = ?
       AND EXISTS (SELECT 1 FROM feedback_admins WHERE user_id = ?)`,
      )
      .bind(id, created_at, previous, actor.id)
      .run();
    return deleted.meta.changes === 1
      ? reply(200, { saved: true })
      : reply(409);
  }

  if (role !== "owner") return reply(403);
  if (body.action === "members") {
    const { results } = await db
      .prepare(
        `SELECT email, user_id IS NOT NULL AS active FROM feedback_admins
       WHERE role = 'admin' ORDER BY email`,
      )
      .all();
    return reply(200, { members: results });
  }
  if (body.action !== "grant" && body.action !== "revoke") return reply(400);
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (
    email === actor.email ||
    email.length > 254 ||
    !/^[a-z0-9._%+'-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email)
  )
    return reply(400);
  const sql =
    body.action === "grant"
      ? "INSERT INTO feedback_admins (email) VALUES (?) ON CONFLICT(email) DO NOTHING"
      : "DELETE FROM feedback_admins WHERE email = ? AND role = 'admin'";
  const result = await db.prepare(sql).bind(email).run();
  if (!result.success) return reply(503);
  return reply(200, { saved: true });
}

export async function onRequest({ request, env }) {
  if (request.method !== "POST") return reply(405);
  if (request.headers.get("Origin") !== new URL(request.url).origin)
    return reply(403);
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json")
    return reply(415);
  let body;
  try {
    const raw = await readBody(request);
    if (raw === null) return reply(413);
    body = JSON.parse(raw);
    if (typeof body?.action !== "string") return reply(400);
  } catch {
    return reply(400);
  }
  try {
    const actor = await actorFor(request, env);
    if (!actor) return reply(401);
    return await handle(env.FEEDBACK_DB, actor, body);
  } catch {
    return reply(503);
  }
}
