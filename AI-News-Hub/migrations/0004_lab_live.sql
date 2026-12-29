-- LLM Lab phase 1: live keys, per-minute limits, metering and idempotent rotation.
-- Customers choose whether volume over the included amount is billed (default) or blocked.
ALTER TABLE lab_customers ADD COLUMN overage_policy TEXT NOT NULL DEFAULT 'bill' CHECK(overage_policy IN('bill','block'));
-- A rotated key points at the key it replaced; the old key keeps working until its new expiry.
ALTER TABLE lab_api_keys ADD COLUMN rotated_from INTEGER REFERENCES lab_api_keys(id);

-- Request counts per customer, request class and UTC minute. Rows older than a few minutes are deleted as a side effect of later requests.
CREATE TABLE IF NOT EXISTS lab_rate_minutes(
  customer_id INTEGER NOT NULL REFERENCES lab_customers(id),
  class TEXT NOT NULL CHECK(class IN('query','sync','management')),
  minute INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(customer_id, class, minute)
);

-- Idempotency-Key outcomes per customer, kept for 24 hours. Secrets are never stored here: a replay returns secret null.
CREATE TABLE IF NOT EXISTS lab_idempotency(
  customer_id INTEGER NOT NULL REFERENCES lab_customers(id),
  idem_key TEXT NOT NULL CHECK(length(idem_key) BETWEEN 16 AND 128),
  request_hash TEXT NOT NULL CHECK(length(request_hash)=64),
  status TEXT NOT NULL CHECK(status IN('in_progress','done')),
  status_code INTEGER,
  response TEXT,
  created_at TEXT NOT NULL CHECK(length(created_at)=24),
  PRIMARY KEY(customer_id, idem_key)
);

-- One line per authenticated request, for the monthly reconciliation (GET /usage/logs/{date}). No query text, no address.
CREATE TABLE IF NOT EXISTS lab_usage_events(
  id INTEGER PRIMARY KEY,
  request_id TEXT NOT NULL UNIQUE,
  key_id INTEGER NOT NULL REFERENCES lab_api_keys(id),
  kst_date TEXT NOT NULL CHECK(length(kst_date)=10),
  occurred_at TEXT NOT NULL CHECK(length(occurred_at)=24),
  operation TEXT NOT NULL,
  status_code INTEGER NOT NULL,
  billable_unit TEXT NOT NULL CHECK(billable_unit IN('query','document','none')),
  billable_count INTEGER NOT NULL DEFAULT 0,
  items TEXT NOT NULL DEFAULT '[]'
);
CREATE INDEX IF NOT EXISTS idx_lab_usage_events_key_date ON lab_usage_events(key_id, kst_date);
