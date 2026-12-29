-- Worker/D1 transaction guards.
-- _tx_assert rows only accept ok=1; the Worker inserts the result of an SQL
-- condition into this table inside a D1 batch so that a false condition makes
-- the whole batch fail and roll back.
CREATE TABLE IF NOT EXISTS _tx_assert(ok INTEGER NOT NULL CHECK(ok=1));

-- A hash-chain node can have only one successor. Concurrent batches that read
-- the same previous audit hash will collide here and be retried safely.
CREATE UNIQUE INDEX IF NOT EXISTS uq_audit_prev ON audit_log(prev_hash);
