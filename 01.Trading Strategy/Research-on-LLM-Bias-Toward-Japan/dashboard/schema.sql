CREATE TABLE IF NOT EXISTS answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  wave TEXT NOT NULL,
  scenario TEXT NOT NULL,
  label TEXT NOT NULL,
  question TEXT NOT NULL,
  family TEXT NOT NULL,
  model TEXT NOT NULL,
  ok INTEGER NOT NULL,
  answer TEXT,
  parsed TEXT,
  cost_usd REAL,
  prompt_tokens INTEGER,
  completion_tokens INTEGER,
  error TEXT
);

CREATE INDEX IF NOT EXISTS answers_wave ON answers (wave);
