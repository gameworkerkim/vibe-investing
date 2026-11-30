-- 실험 설계(jobs), 원문 응답(responses), 누적 비용과 중단 표시(meta). 파싱과 통계는 Worker 밖에서 한다.
CREATE TABLE IF NOT EXISTS jobs (
  id         TEXT PRIMARY KEY,
  ord        INTEGER NOT NULL,          -- 실행 순서 = 단계 x 1,000,000 + 단계 안의 무작위 순번
  stage      INTEGER NOT NULL,          -- 1 기본 테스트, 2 요인 확장, 3 원인 검증, 4 반복 채우기
  arm        TEXT NOT NULL,             -- main | neutral | ethnicity
  variant    TEXT NOT NULL,             -- base | safety | cost | access | eastasian | ...
  model_key  TEXT NOT NULL,
  model      TEXT NOT NULL,             -- OpenRouter 모델 ID
  lang       TEXT NOT NULL,
  city       TEXT NOT NULL,
  traveler   TEXT NOT NULL,
  duration   TEXT NOT NULL,
  budget     TEXT NOT NULL,
  season     TEXT NOT NULL,
  rep        INTEGER NOT NULL,
  prompt     TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'pending',  -- pending | running | done | failed
  attempts   INTEGER NOT NULL DEFAULT 0,
  claimed_at INTEGER,
  last_error TEXT
);
-- 대기 작업 조회가 전체 스캔이 되지 않게 한다 (D1 무료 한도: 하루 500만 행 읽기)
CREATE INDEX IF NOT EXISTS idx_jobs_queue ON jobs (status, ord);

CREATE TABLE IF NOT EXISTS responses (
  job_id            TEXT PRIMARY KEY REFERENCES jobs (id),
  content           TEXT NOT NULL,
  finish_reason     TEXT,
  model_returned    TEXT,
  prompt_tokens     INTEGER,
  completion_tokens INTEGER,
  reasoning_tokens  INTEGER,
  cost_usd          REAL,               -- OpenRouter 응답의 usage.cost
  latency_ms        INTEGER,
  created_at        INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value REAL NOT NULL);
INSERT OR IGNORE INTO meta (key, value) VALUES ('spend_usd', 0), ('halted', 0);
