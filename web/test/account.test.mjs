import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { buildSync } from "esbuild";

const script = buildSync({
  entryPoints: [
    fileURLToPath(new URL("../app/useProfile.ts", import.meta.url)),
  ],
  bundle: true,
  platform: "node",
  packages: "external",
  write: false,
}).outputFiles[0].text;

// Run only the mount effects and record their state changes. No real accounts,
// browser storage or network requests participate in these tests.
function mount(client, suffix = "") {
  const updates = [];
  const storage = new Map();
  const hooks = {
    useState: (value) => [
      typeof value === "function" ? value() : value,
      (next) => updates.push(next),
    ],
    useCallback: (fn) => fn,
    useEffect: (fn) => fn(),
    useRef: (current) => ({ current }),
  };
  const location = new URL("https://practice.example.org/" + suffix);
  const module = {};
  runInNewContext(script, {
    module,
    require: (name) =>
      name === "react" ? hooks : { createClient: () => client },
    location,
    URLSearchParams,
    history: {
      replaceState: (_, __, path) => (location.href = new URL(path, location)),
    },
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
    window: { addEventListener() {}, setTimeout() {} },
    navigator: { onLine: true },
    process: {
      env: {
        NEXT_PUBLIC_SUPABASE_URL: "https://example.invalid",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
      },
    },
  });
  return { ...module.exports, location, updates, storage };
}

test("a failed Google callback shows fixed guidance and clears provider details", () => {
  const auth = {
    onAuthStateChange: (notify) => {
      notify("INITIAL_SESSION", null);
      return { data: { subscription: {} } };
    },
  };
  for (const suffix of [
    "?error=access_denied&error_description=private",
    "#error_code=private",
    "?code=private",
  ]) {
    const { useConnection, updates, location } = mount({ auth }, suffix);
    useConnection();
    assert.equal(location.href, "https://practice.example.org/");
    assert.match(updates.join(" "), /Google/);
    assert.doesNotMatch(updates.join(" "), /private/);
  }
  const { useConnection, updates, location } = mount({ auth }, "?lesson=A1-0");
  useConnection();
  assert.equal(location.search, "?lesson=A1-0");
  assert.equal(
    updates.some((value) => typeof value === "string"),
    false,
  );
});

test("only approved accounts can start sync or review a missing cloud copy", async () => {
  for (const [priorRevision, access, status] of [
    [0, { data: false }, "Account restricted"],
    [5, { data: false }, "Account restricted"],
    [5, { error: { code: "42501" } }, "Account restricted"],
    [5, { error: { code: "503" } }, "Sync pending"],
    [5, { data: true }, "Review changes"],
    [0, { data: true }, "Synced"],
  ]) {
    let inserted;
    const client = {
      from: () => client,
      select: () => client,
      eq: () => client,
      maybeSingle: async () => ({ data: inserted ?? null }),
      insert: (row) => {
        inserted = row;
        return client;
      },
      rpc: async (name) => {
        assert.equal(name, "is_owner");
        return access;
      },
    };
    const { useProfile, updates, storage } = mount(client);
    const revision = "hallofox-v2:account:member:revision";
    if (priorRevision) storage.set(revision, String(priorRevision));
    useProfile({ client, accountId: "member" });
    await new Promise(setImmediate);
    assert.equal(updates.at(-1), status);
    assert.equal(Boolean(inserted), status === "Synced");
    if (inserted) {
      assert.equal(inserted.user_id, "member");
      assert.equal(inserted.revision, 1);
      assert.equal(storage.get(revision), "1");
    } else assert.equal(Number(storage.get(revision) ?? 0), priorRevision);
    assert.equal(
      updates.some((value) => value?.fields?.includes("Missing cloud copy")),
      status === "Review changes",
    );
  }
});
