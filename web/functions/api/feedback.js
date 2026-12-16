import { validSuggestion } from "../../app/suggestions.ts";
import { readBody } from "../../server/request.js";

function reply(status) {
  return Response.json(
    { received: status === 200 },
    { status, headers: { "Cache-Control": "no-store", Allow: "POST" } },
  );
}

export async function onRequest({ request, env }) {
  if (request.method !== "POST") return reply(405);
  if (request.headers.get("Origin") !== new URL(request.url).origin)
    return reply(403);
  if (
    request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    return reply(415);

  let draft;
  try {
    const body = await readBody(request);
    if (body === null) return reply(413);
    draft = JSON.parse(body);
    if (!validSuggestion(draft)) return reply(400);
  } catch {
    return reply(400);
  }

  const { id, category } = draft;
  const message = draft.message.trim();
  const db = env.FEEDBACK_DB;
  if (!db) return reply(503);
  try {
    // A single atomic statement limits bursts without tracking people or IPs.
    const result = await db
      .prepare(
        `INSERT INTO feedback (id, category, message)
       SELECT ?, ?, ?
       WHERE (SELECT COUNT(*) FROM feedback WHERE created_at >= datetime('now', '-1 minute')) < 30
       ON CONFLICT(id) DO NOTHING`,
      )
      .bind(id, category, message)
      .run();
    if (!result.success) return reply(503);
    if (result.meta.changes === 1) return reply(200);
    // A previous attempt may have succeeded before the connection dropped.
    const saved = await db
      .prepare(
        "SELECT 1 FROM feedback WHERE id = ? AND category = ? AND message = ?",
      )
      .bind(id, category, message)
      .first();
    return reply(saved ? 200 : 429);
  } catch {
    return reply(503);
  }
}
