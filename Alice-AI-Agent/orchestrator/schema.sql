-- Central tables, created next to the bot schema (settings, jobs, queue_jobs …)
-- that the reused Slack ingress writes to.
CREATE TABLE IF NOT EXISTS outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dedupe_key TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  thread_ts TEXT,
  text TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'queued',
  attempts INTEGER NOT NULL DEFAULT 0,
  next_at INTEGER NOT NULL,
  sent_ts TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_outbox_due ON outbox (state, next_at);

CREATE TABLE IF NOT EXISTS alerts (
  key TEXT PRIMARY KEY,
  severity TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_alerts_time ON alerts (created_at);

CREATE TABLE IF NOT EXISTS usage_steps (
  bot TEXT NOT NULL,
  date_kst TEXT NOT NULL,
  step INTEGER NOT NULL,
  PRIMARY KEY (bot, date_kst)
);

CREATE TABLE IF NOT EXISTS schedules (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  spec TEXT NOT NULL,
  action_json TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  misfire TEXT NOT NULL,
  state TEXT NOT NULL,
  next_run_at INTEGER,
  last_run_at INTEGER,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_schedules_due ON schedules (state, next_run_at);

CREATE TABLE IF NOT EXISTS schedule_runs (
  schedule_id TEXT NOT NULL,
  scheduled_at INTEGER NOT NULL,
  outcome TEXT NOT NULL,
  task_id TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (schedule_id, scheduled_at)
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  bot TEXT NOT NULL,
  instruction TEXT NOT NULL,
  state TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  wait_until INTEGER NOT NULL DEFAULT 0,
  channel_id TEXT NOT NULL,
  thread_ts TEXT,
  source TEXT NOT NULL,
  requested_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  finished_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_tasks_state ON tasks (state, created_at);

CREATE TABLE IF NOT EXISTS task_items (
  task_id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  input TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'queued',
  attempt INTEGER NOT NULL DEFAULT 1,
  run_id TEXT,
  result TEXT,
  error_class TEXT,
  model TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (task_id, seq)
);
CREATE INDEX IF NOT EXISTS idx_task_items_state ON task_items (state);

-- Start declarations. A task runs only while its newest assignment has slack_ts.
CREATE TABLE IF NOT EXISTS assignments (
  task_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  declared_provider TEXT NOT NULL,
  declared_model TEXT NOT NULL,
  reason TEXT NOT NULL,
  outbox_id INTEGER NOT NULL,
  slack_ts TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (task_id, version)
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- Plain-language requests waiting for, or answered by, a supervisor model.
CREATE TABLE IF NOT EXISTS intents (
  event_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  root_ts TEXT NOT NULL,
  text TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'queued',
  tried TEXT NOT NULL DEFAULT '',
  supervisor TEXT,
  run_id TEXT,
  repair INTEGER NOT NULL DEFAULT 0,
  sent_at INTEGER,
  answer TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_intents_state ON intents (state, created_at);

CREATE TABLE IF NOT EXISTS supervisor_states (
  alias TEXT PRIMARY KEY,
  cooldown_until INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  last_success INTEGER
);

CREATE TABLE IF NOT EXISTS supervisor_transitions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_alias TEXT,
  to_alias TEXT NOT NULL,
  reason TEXT NOT NULL,
  event_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
