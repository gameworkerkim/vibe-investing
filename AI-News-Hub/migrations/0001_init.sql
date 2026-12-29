-- AI News Hub production schema (Cloudflare D1 / SQLite)
-- Excludes local-only tables: local_credentials and local dev sessions.
-- Production authentication is Supabase Auth; users are linked by supabase_user_id.

CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY,
  handle TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK(role IN('contributor','reviewer','admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN('active','suspended')),
  cohort TEXT NOT NULL DEFAULT 'points' CHECK(cohort IN('points','control')),
  email TEXT,
  supabase_user_id TEXT,
  created_at TEXT NOT NULL CHECK(length(created_at)=24)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_supabase ON users(supabase_user_id) WHERE supabase_user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email ON users(email) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS sources(
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  home_url TEXT NOT NULL,
  rights_confirmed INTEGER NOT NULL DEFAULT 0,
  allow_search INTEGER NOT NULL DEFAULT 0,
  allow_display INTEGER NOT NULL DEFAULT 0,
  allow_training INTEGER NOT NULL DEFAULT 0,
  related_party INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL CHECK(length(created_at)=24)
);

CREATE TABLE IF NOT EXISTS articles(
  id INTEGER PRIMARY KEY,
  source_id INTEGER NOT NULL REFERENCES sources(id),
  source_url TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  lang TEXT NOT NULL,
  topic TEXT NOT NULL,
  artist TEXT NOT NULL DEFAULT '',
  source_published_at TEXT NOT NULL,
  generated_at TEXT NOT NULL,
  model TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN('draft','in_review','held','rejected','published','corrected','retracted')),
  version INTEGER NOT NULL DEFAULT 0,
  status_reason TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL CHECK(length(created_at)=24)
);

CREATE TABLE IF NOT EXISTS claims(
  id INTEGER PRIMARY KEY,
  article_id INTEGER NOT NULL REFERENCES articles(id),
  seq INTEGER NOT NULL,
  text TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'unverified' CHECK(status IN('unverified','announced','cross_checked','corrected')),
  checked_at TEXT,
  UNIQUE(article_id,seq)
);

CREATE TABLE IF NOT EXISTS article_versions(
  id INTEGER PRIMARY KEY,
  article_id INTEGER NOT NULL REFERENCES articles(id),
  version INTEGER NOT NULL,
  claims_json TEXT NOT NULL,
  reason TEXT NOT NULL,
  suggestion_id INTEGER,
  claim_id INTEGER,
  old_text TEXT,
  new_text TEXT,
  actor_id INTEGER NOT NULL,
  created_at TEXT NOT NULL CHECK(length(created_at)=24),
  UNIQUE(article_id,version)
);

CREATE TABLE IF NOT EXISTS suggestions(
  id INTEGER PRIMARY KEY,
  article_id INTEGER NOT NULL REFERENCES articles(id),
  claim_id INTEGER NOT NULL REFERENCES claims(id),
  base_version INTEGER NOT NULL,
  author_id INTEGER NOT NULL REFERENCES users(id),
  type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK(severity IN('minor','major','critical')),
  old_text TEXT NOT NULL,
  proposed_text TEXT NOT NULL,
  norm_text TEXT NOT NULL,
  rationale TEXT NOT NULL,
  seen_in_ai TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK(status IN('submitted','in_review','held','approved','rejected','appealed','rejected_final','reverted')),
  reviewer_id INTEGER REFERENCES users(id),
  decided_by INTEGER REFERENCES users(id),
  decision_reason TEXT NOT NULL DEFAULT '',
  recurrence INTEGER NOT NULL DEFAULT 0,
  prev_claim_status TEXT,
  applied_version INTEGER,
  kst_day TEXT NOT NULL,
  created_at TEXT NOT NULL CHECK(length(created_at)=24),
  decided_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_open_suggestion ON suggestions(claim_id,norm_text) WHERE status IN('submitted','in_review','held','appealed');
CREATE INDEX IF NOT EXISTS ix_sug_author ON suggestions(author_id,kst_day);

CREATE TABLE IF NOT EXISTS evidence(
  id INTEGER PRIMARY KEY,
  suggestion_id INTEGER NOT NULL REFERENCES suggestions(id),
  url TEXT NOT NULL,
  host TEXT NOT NULL,
  grade TEXT NOT NULL CHECK(grade IN('A','B','C')),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL CHECK(length(created_at)=24),
  UNIQUE(suggestion_id,url)
);

CREATE TABLE IF NOT EXISTS appeals(
  id INTEGER PRIMARY KEY,
  suggestion_id INTEGER NOT NULL UNIQUE REFERENCES suggestions(id),
  reason TEXT NOT NULL,
  original_decider INTEGER NOT NULL,
  outcome TEXT,
  created_at TEXT NOT NULL CHECK(length(created_at)=24)
);

CREATE TABLE IF NOT EXISTS reports(
  id INTEGER PRIMARY KEY,
  reporter_id INTEGER NOT NULL REFERENCES users(id),
  target_type TEXT NOT NULL CHECK(target_type IN('article','suggestion')),
  target_id INTEGER NOT NULL,
  category TEXT NOT NULL,
  detail TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN('open','resolved')),
  resolution TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL CHECK(length(created_at)=24)
);

CREATE TABLE IF NOT EXISTS point_ledger(
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  suggestion_id INTEGER REFERENCES suggestions(id),
  kind TEXT NOT NULL CHECK(kind IN('award','confirm','reverse','adjust')),
  pending_delta INTEGER NOT NULL,
  confirmed_delta INTEGER NOT NULL,
  idem_key TEXT NOT NULL UNIQUE,
  reason TEXT NOT NULL,
  actor_id INTEGER NOT NULL,
  created_at TEXT NOT NULL CHECK(length(created_at)=24)
);

CREATE TABLE IF NOT EXISTS notifications(
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  message TEXT NOT NULL,
  created_at TEXT NOT NULL CHECK(length(created_at)=24)
);

CREATE TABLE IF NOT EXISTS events(
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id),
  article_id INTEGER NOT NULL,
  cohort TEXT NOT NULL,
  kst_day TEXT NOT NULL,
  created_at TEXT NOT NULL CHECK(length(created_at)=24),
  UNIQUE(kind,user_id,article_id,kst_day)
);

CREATE TABLE IF NOT EXISTS audit_log(
  id INTEGER PRIMARY KEY,
  actor_id INTEGER NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  detail TEXT NOT NULL,
  prev_hash TEXT NOT NULL,
  hash TEXT NOT NULL,
  created_at TEXT NOT NULL CHECK(length(created_at)=24)
);

CREATE TABLE IF NOT EXISTS partner_inquiries(
  id INTEGER PRIMARY KEY,
  company TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  lang TEXT NOT NULL CHECK(lang IN('ko','en','zh')),
  product TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN('new','contacted','closed')),
  created_at TEXT NOT NULL CHECK(length(created_at)=24)
);

-- Append-only tables
CREATE TRIGGER IF NOT EXISTS point_ledger_no_update BEFORE UPDATE ON point_ledger BEGIN SELECT RAISE(ABORT,'point_ledger is append-only'); END;
CREATE TRIGGER IF NOT EXISTS point_ledger_no_delete BEFORE DELETE ON point_ledger BEGIN SELECT RAISE(ABORT,'point_ledger is append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_log_no_update BEFORE UPDATE ON audit_log BEGIN SELECT RAISE(ABORT,'audit_log is append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_log_no_delete BEFORE DELETE ON audit_log BEGIN SELECT RAISE(ABORT,'audit_log is append-only'); END;
CREATE TRIGGER IF NOT EXISTS article_versions_no_update BEFORE UPDATE ON article_versions BEGIN SELECT RAISE(ABORT,'article_versions is append-only'); END;
CREATE TRIGGER IF NOT EXISTS article_versions_no_delete BEFORE DELETE ON article_versions BEGIN SELECT RAISE(ABORT,'article_versions is append-only'); END;
