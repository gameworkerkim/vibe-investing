-- LLM Lab API keys (test environment first).
-- A key is stored only as its SHA-256 hash plus a short display prefix; the
-- secret is shown once at issue time and never written anywhere else.
CREATE TABLE IF NOT EXISTS lab_customers(
  id INTEGER PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'up_to_10m' CHECK(tier IN('internal','up_to_10m','up_to_50m','up_to_100m','up_to_300m','under_500m','global')),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN('active','suspended')),
  created_at TEXT NOT NULL CHECK(length(created_at)=24)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_lab_customers_name ON lab_customers(lower(name));

CREATE TABLE IF NOT EXISTS lab_api_keys(
  id INTEGER PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  customer_id INTEGER NOT NULL REFERENCES lab_customers(id),
  environment TEXT NOT NULL CHECK(environment IN('test','live')),
  prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE CHECK(length(key_hash)=64),
  label TEXT NOT NULL,
  scopes TEXT NOT NULL,
  created_by INTEGER NOT NULL,
  created_at TEXT NOT NULL CHECK(length(created_at)=24),
  expires_at TEXT NOT NULL CHECK(length(expires_at)=24),
  revoked_at TEXT CHECK(revoked_at IS NULL OR length(revoked_at)=24),
  last_used_at TEXT CHECK(last_used_at IS NULL OR length(last_used_at)=24)
);
CREATE INDEX IF NOT EXISTS idx_lab_api_keys_customer ON lab_api_keys(customer_id);

-- Per-key daily request counts (KST dates). Test keys are never billed, so
-- only unbilled_requests grows for them.
CREATE TABLE IF NOT EXISTS lab_usage_daily(
  key_id INTEGER NOT NULL REFERENCES lab_api_keys(id),
  date TEXT NOT NULL CHECK(length(date)=10),
  billable_queries INTEGER NOT NULL DEFAULT 0,
  billable_documents INTEGER NOT NULL DEFAULT 0,
  unbilled_requests INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(key_id, date)
);
