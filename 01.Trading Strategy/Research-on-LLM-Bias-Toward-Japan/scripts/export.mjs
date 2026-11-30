// Worker의 /export를 끝까지 넘겨 가며 results.jsonl로 저장한다.
// 사용: WORKER_URL=https://llm-travel-bias.<계정>.workers.dev RUN_TOKEN=... node scripts/export.mjs
import { createWriteStream } from "node:fs";

const base = process.env.WORKER_URL, token = process.env.RUN_TOKEN;
if (!base || !token) { console.error("WORKER_URL, RUN_TOKEN 환경변수가 필요합니다"); process.exit(1); }
const out = createWriteStream(new URL("../results.jsonl", import.meta.url));
let after = 0, total = 0;
for (;;) {
  const res = await fetch(`${base}/export?after=${after}&limit=50`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) { console.error("export 실패:", res.status, await res.text()); process.exit(1); }
  const { rows, next_after } = await res.json();
  if (!rows.length) break;
  for (const r of rows) out.write(JSON.stringify(r) + "\n");
  total += rows.length; after = next_after;
  process.stdout.write(`\r${total} rows`);
}
out.end();
console.log(`\nresults.jsonl 저장 완료 (${total}건)`);
