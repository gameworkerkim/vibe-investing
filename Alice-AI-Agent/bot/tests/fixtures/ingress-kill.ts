// Crash fixture: commits one job, verifies the commit, then SIGKILLs itself
// inside the ack callback so the ack is never delivered.
import { SlackIngress } from "../../src/ingress/receiver.ts";
import { jobCount, mention, openTestDb, testConfig } from "../helpers.ts";

const dir = process.argv[2];
if (!dir) throw new Error("missing_dir");
const config = testConfig(dir);
const db = openTestDb(dir);
db.exec("PRAGMA synchronous=FULL");
const ingress = new SlackIngress({ db, config, isBotEnabled: () => true });
await ingress.receive(mention("EvKill", "<@UBOTLOCAL> crash", "1700000000.000099"), async () => {
  if (jobCount(db) !== 1) throw new Error("not_committed");
  process.kill(process.pid, "SIGKILL");
  throw new Error("kill_failed");
});
throw new Error("unexpected_return");
