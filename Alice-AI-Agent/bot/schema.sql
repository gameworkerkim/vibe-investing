CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS jobs (
  team_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  root_ts TEXT NOT NULL,
  event_ts TEXT NOT NULL,
  question TEXT NOT NULL,
  status TEXT NOT NULL,
  lock_until INTEGER NOT NULL DEFAULT 0,
  generated_text TEXT,
  slack_reply_ts TEXT,
  error_class TEXT,
  input_tokens INTEGER,
  output_tokens INTEGER,
  reserved_usd REAL,
  reserved_tokens INTEGER,
  usage_date_kst TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (team_id, event_id)
);

CREATE INDEX IF NOT EXISTS idx_jobs_thread
  ON jobs (team_id, channel_id, root_ts, event_ts);
CREATE INDEX IF NOT EXISTS idx_jobs_expires ON jobs (expires_at);

CREATE TABLE IF NOT EXISTS turns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  root_ts TEXT NOT NULL,
  user_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  user_text TEXT NOT NULL,
  assistant_text TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_turns_context
  ON turns (team_id, channel_id, root_ts, user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_turns_expires ON turns (expires_at);

CREATE TABLE IF NOT EXISTS thread_locks (
  team_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  root_ts TEXT NOT NULL,
  event_id TEXT NOT NULL,
  lock_until INTEGER NOT NULL,
  PRIMARY KEY (team_id, channel_id, root_ts)
);

CREATE TABLE IF NOT EXISTS rate_minute (
  user_id TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (user_id, window_start)
);

CREATE TABLE IF NOT EXISTS usage_daily (
  date_kst TEXT PRIMARY KEY,
  calls INTEGER NOT NULL DEFAULT 0,
  tokens INTEGER NOT NULL DEFAULT 0,
  reserved_usd REAL NOT NULL DEFAULT 0,
  actual_usd REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS notices (
  notice_key TEXT PRIMARY KEY,
  last_sent_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS dlq_events (
  team_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  received_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (team_id, event_id)
);

CREATE TABLE IF NOT EXISTS budget_attempts (
  attempt_id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  date_kst TEXT NOT NULL,
  reserved_usd REAL NOT NULL,
  reserved_tokens INTEGER NOT NULL,
  actual_usd REAL,
  actual_tokens INTEGER,
  status TEXT NOT NULL,
  owner_lock_until INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_budget_attempts_job
  ON budget_attempts (team_id, event_id, status);
CREATE INDEX IF NOT EXISTS idx_budget_attempts_date
  ON budget_attempts (date_kst, status);

CREATE TABLE IF NOT EXISTS queue_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  available_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  leased_until INTEGER NOT NULL DEFAULT 0,
  UNIQUE(team_id, event_id)
);

CREATE INDEX IF NOT EXISTS idx_queue_due
  ON queue_jobs (available_at, leased_until);

CREATE TABLE IF NOT EXISTS role_versions (
  version INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  changed_by TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS handoffs (
  team_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  root_ts TEXT NOT NULL,
  from_event_id TEXT NOT NULL,
  target_bot TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (team_id, from_event_id)
);

CREATE INDEX IF NOT EXISTS idx_handoffs_thread ON handoffs (team_id, channel_id, root_ts);

-- D12/P2: development jobs delegated from Slack (!dev) to the host runner.
-- The bot only stores and reports; the runner (host process) pulls and executes.
CREATE TABLE IF NOT EXISTS dev_jobs (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  root_ts TEXT NOT NULL,
  requested_by TEXT NOT NULL,
  agent TEXT NOT NULL,
  repo_alias TEXT NOT NULL,
  repo_url TEXT NOT NULL,
  instruction TEXT NOT NULL,
  status TEXT NOT NULL,
  date_kst TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  claimed_at INTEGER,
  finished_at INTEGER,
  runner_id TEXT,
  result_json TEXT,
  posted_ts TEXT
);

CREATE INDEX IF NOT EXISTS idx_dev_jobs_status ON dev_jobs (status, created_at);
CREATE INDEX IF NOT EXISTS idx_dev_jobs_date ON dev_jobs (date_kst);
