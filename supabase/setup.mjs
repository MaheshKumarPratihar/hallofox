// Build a single pasteable SQL Editor query from the same migrations tested in CI.
// Each marker is created in the corresponding migration's transaction.
import { readFileSync } from "node:fs";

const migrations = [
  ["001_progress.sql", "public.progress"],
  ["002_reminders.sql", "public.reminders"],
  ["003_members.sql", "hallofox_private.members"],
  ["004_google_signup.sql", "hallofox_private.suspended_profiles"],
];

const sql = migrations.map(([file, marker]) => {
  const source = readFileSync(new URL("./migrations/" + file, import.meta.url), "utf8");
  const body = source.match(/^begin;\s*\n([\s\S]*)\ncommit;\s*$/m)?.[1];
  if (!body || body.includes("$hallofox$")) throw Error("Check migration " + file);
  return `-- ${file}
if to_regclass('${marker}') is null then
${body}
end if;`;
});

console.log(`-- Hallofox · self-service Google registration
-- Run the whole script in the dedicated project's SQL Editor. Earlier steps
-- reproduce the schema history. Step 004 retires all invitation and spot checks.
-- Existing profiles are preserved. No emails or notifications are sent.
do $hallofox$
begin
  if to_regclass('hallofox_private.suspended_profiles') is not null then
    return;
  end if;
  if to_regclass('public.progress') is not null
     and to_regprocedure('public.is_owner()') is null then
    raise exception 'Unexpected progress table. Check that this is the Hallofox project.';
  end if;

${sql.join("\n\n")}
end;
$hallofox$;
select 'Ready for Google sign-in' as status;`);
