import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

export function inbox(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(
    readFileSync(new URL("../scripts/feedback.sql", import.meta.url), "utf8"),
  );
  const FEEDBACK_DB = {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        async all() {
          return { results: stmt.all() };
        },
        bind: (...values) => ({
          async run() {
            const { changes } = stmt.run(...values);
            return { success: true, meta: { changes } };
          },
          async all() {
            return { results: stmt.all(...values) };
          },
          async first() {
            return stmt.get(...values) ?? null;
          },
        }),
      };
    },
  };
  return {
    db,
    env: { FEEDBACK_DB },
    rows: () => db.prepare("SELECT * FROM feedback").all(),
  };
}
