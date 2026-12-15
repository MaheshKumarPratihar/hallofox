import { timingSafeEqual } from "node:crypto";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import webPush from "npm:web-push@3.6.7";
import titles from "./titles.json" with { type: "json" };
import { allowedEndpoint, chooseLesson } from "./policy.ts";

type Member = { user_id: string; email: string | null };

const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error("Missing scheduler configuration");
  return value;
};
const empty = (status = 204) => new Response(null, { status });

// No browser credentials or CORS. The old single-recipient email token cannot
// authorize a request for the group's mail.
Deno.serve(async (request) => {
  if (request.method !== "POST") return empty(405);
  const channel = request.headers.get("x-reminder-channel");
  if (channel !== "email" && channel !== "push") return empty(401);
  const bytes = new TextEncoder();
  const provided = bytes.encode(request.headers.get("x-reminder-token") ?? "");
  const expected = bytes.encode(
    Deno.env.get(
      channel === "push" ? "PUSH_JOB_SECRET" : "EMAIL_BATCH_SECRET",
    ) ?? "",
  );
  if (
    expected.length < 32 ||
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    return empty(401);
  }

  try {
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

    const { data: members, error } = await db.rpc("reminder_members", {
      p_channel: channel,
    });
    if (error || !Array.isArray(members)) return empty(503);

    async function dispatch({ user_id, email }: Member) {
      // MailApp accepts lists. Require one verified address per claim.
      if (
        channel === "email" &&
        (!email || !/^[^\s,;<>@]+@[^\s,;<>@]+$/.test(email))
      )
        throw new Error("Invalid recipient");
      const { data, error } = await db.rpc("claim_reminder", {
        p_owner: user_id,
        p_channel: channel,
      });
      if (error) throw error;
      if (!data || data.expires <= Date.now()) return;
      const lesson = chooseLesson(data, titles) as keyof typeof titles;
      if (channel === "email") {
        const url = new URL(site);
        const settings = new URL(site);
        url.searchParams.set("lesson", lesson);
        settings.searchParams.set("settings", "reminders");
        return {
          to: email,
          title: titles[lesson],
          url: url.href,
          settings: settings.href,
          expires: data.expires,
        };
      }

      const sub = data.subscription;
      if (!allowedEndpoint(sub.endpoint)) throw new Error("Invalid endpoint");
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
          .eq("user_id", user_id)
          .eq("preference_id", data.preference)
          .eq("channel", "push");
        if (removed.error) throw removed.error;
      } else if (!result.ok) throw new Error("Push failed");
    }

    // One failed delivery must not suppress a different learner's claimed mail.
    const results = await Promise.allSettled(members.map(dispatch));
    const failed = results.some((result) => result.status === "rejected");
    const messages = results.flatMap((result) =>
      result.status === "fulfilled" && result.value ? [result.value] : [],
    );
    if (!messages.length) return empty(failed ? 502 : 204);
    return Response.json(
      { messages, failed },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    // Third-party error messages can include private subscription URLs.
    return empty(503);
  }
});
