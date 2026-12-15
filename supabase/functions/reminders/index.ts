import { timingSafeEqual } from "node:crypto";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import webPush from "npm:web-push@3.6.7";
import titles from "./titles.json" with { type: "json" };
import { allowedEndpoint, chooseLesson } from "./policy.ts";

const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error("Missing scheduler configuration");
  return value;
};
const empty = (status = 204) => new Response(null, { status });

// No browser credentials or CORS. Each job has a different private token.
Deno.serve(async (request) => {
  if (request.method !== "POST") return empty(405);
  const channel = request.headers.get("x-reminder-channel");
  if (channel !== "email" && channel !== "push") return empty(401);
  const bytes = new TextEncoder();
  const provided = bytes.encode(request.headers.get("x-reminder-token") ?? "");
  const expected = bytes.encode(
    Deno.env.get(channel === "push" ? "PUSH_JOB_SECRET" : "EMAIL_JOB_SECRET") ??
      "",
  );
  if (
    expected.length < 32 ||
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    return empty(401);
  }

  try {
    const owner = env("REMINDER_OWNER_ID");
    const site = new URL(env("REMINDER_SITE_URL"));
    if (
      site.protocol !== "https:" ||
      site.search ||
      site.hash ||
      site.username ||
      site.password
    )
      return empty(503);
    const vapidDetails =
      channel === "push"
        ? {
            subject: site.origin,
            publicKey: env("VAPID_PUBLIC_KEY"),
            privateKey: env("VAPID_PRIVATE_KEY"),
          }
        : undefined;
    const secret = Deno.env.get("SUPABASE_SECRET_KEYS");
    const db = createClient(
      env("SUPABASE_URL"),
      secret ? JSON.parse(secret).default : env("SUPABASE_SERVICE_ROLE_KEY"),
      {
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );

    const { data, error } = await db.rpc("claim_reminder", {
      p_owner: owner,
      p_channel: channel,
    });
    if (error) return empty(503);
    if (!data || data.expires <= Date.now()) return empty();
    const lesson = chooseLesson(data, titles) as keyof typeof titles;
    if (channel === "email") {
      const url = new URL(site);
      const settings = new URL(site);
      url.searchParams.set("lesson", lesson);
      settings.searchParams.set("settings", "reminders");
      return Response.json(
        {
          title: titles[lesson],
          url: url.href,
          settings: settings.href,
          expires: data.expires,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const sub = data.subscription;
    if (!allowedEndpoint(sub.endpoint)) return empty(422);
    const payload = JSON.stringify({ lesson, expires: data.expires });
    const details = webPush.generateRequestDetails(sub, payload, {
      TTL: Math.max(0, Math.floor((data.expires - Date.now()) / 1000)),
      vapidDetails,
    });
    const result = await fetch(sub.endpoint, {
      method: "POST",
      headers: details.headers,
      body: details.body,
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (result.status === 404 || result.status === 410) {
      // Preserve a newly registered phone if this request raced a settings change.
      const removed = await db
        .from("reminders")
        .delete()
        .eq("user_id", owner)
        .eq("preference_id", data.preference)
        .eq("channel", "push");
      return empty(removed.error ? 503 : 204);
    }
    return empty(result.ok ? 204 : 502);
  } catch {
    // Third-party error messages can include private subscription URLs.
    return empty(503);
  }
});
