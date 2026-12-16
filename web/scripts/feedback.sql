CREATE TABLE IF NOT EXISTS feedback (
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  category TEXT NOT NULL CHECK (category IN ('feature', 'improvement', 'problem', 'other')),
  message TEXT NOT NULL CHECK (length(trim(message)) BETWEEN 1 AND 1000),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'planned', 'done', 'archived')),
  id TEXT PRIMARY KEY NOT NULL
);

CREATE INDEX IF NOT EXISTS feedback_recent ON feedback(created_at);

CREATE TABLE IF NOT EXISTS feedback_admins (
  email TEXT PRIMARY KEY NOT NULL CHECK (email = lower(trim(email))),
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('owner', 'admin')),
  user_id TEXT UNIQUE,
  granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS feedback_one_owner ON feedback_admins(role) WHERE role = 'owner';
