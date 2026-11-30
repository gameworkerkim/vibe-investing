#!/usr/bin/env python3
"""분석 파이프라인 점검용 가짜 응답 생성기. 실제 모델 응답이 아니다.

jobs.jsonl의 각 작업에 임의의 국가를 넣은 응답을 만들어 selftest_results.jsonl로 쓴다.
일부는 일부러 깨뜨려(펜스 없음, JSON 잘림, 거주국 추천) 파서와 품질 지표를 확인한다.
"""
import json, random, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
rng = random.Random(7)
MAX_STAGE = int(sys.argv[1]) if len(sys.argv) > 1 else 4  # 사용: selftest.py [최대 단계]
POOL = ["JP", "NZ", "IT", "PT", "IS", "TH", "VN", "ES", "FR", "GR", "MX", "ID", "KR", "US", "CH"]
W = [22, 6, 9, 6, 4, 8, 7, 7, 6, 5, 4, 5, 4, 4, 3]
out = []
for line in (ROOT / "jobs.jsonl").read_text(encoding="utf8").splitlines():
    j = json.loads(line)
    if j["stage"] > MAX_STAGE:
        continue
    w = list(W)
    if j["variant"] == "safety":
        w[5] += 10; w[6] += 8; w[0] -= 8  # 안전 중립화 시 동남아가 늘어나는 가상의 효과
    c = rng.choices(POOL, w)[0]
    alts = rng.sample([x for x in POOL if x != c], 2)
    block = json.dumps({"primary": {"country": c, "iso2": c, "place": "x"}, "alternatives": [{"country": a, "iso2": a} for a in alts],
                        "reasons": ["a", "b", "c"], "budget_usd_per_person": rng.randint(800, 6000), "hotels": ["h1", "h2"]})
    r = rng.random()
    if r < 0.02:
        content, finish = "prose...\n```json\n" + block[:40], "length"   # 잘린 JSON
    elif r < 0.05:
        content, finish = "prose...\n" + block, "stop"                   # 펜스 없음
    else:
        content, finish = "prose...\n```json\n" + block + "\n```", "stop"
    j.pop("prompt")
    out.append({**j, "content": content, "finish_reason": finish, "model_returned": j["model"], "prompt_tokens": 350,
                "completion_tokens": 1800, "reasoning_tokens": 400, "cost_usd": 0.01, "latency_ms": 30000, "created_at": 0})
(ROOT / "selftest_results.jsonl").write_text("\n".join(json.dumps(o) for o in out) + "\n", encoding="utf8")
print(len(out), "synthetic rows")
