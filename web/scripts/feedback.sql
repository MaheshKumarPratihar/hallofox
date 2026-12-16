CREATE TABLE IF NOT EXISTS feedback (
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  category TEXT NOT NULL CHECK (category IN ('feature', 'improvement', 'problem', 'other')),
  message TEXT NOT NULL CHECK (length(trim(message)) BETWEEN 1 AND 1000),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'planned', 'done', 'archived')),
  id TEXT PRIMARY KEY NOT NULL
);

CREATE INDEX IF NOT EXISTS feedback_recent ON feedback(created_at);
