import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { SlackIngress } from "../src/ingress/receiver.ts";
import { jobCount, mention, openTestDb, tempDir, testConfig } from "./helpers.ts";

function setup(botEnabled = true) {
  const dir = tempDir();
  const config = testConfig(dir);
  const db = openTestDb(dir);
  let enabled = botEnabled;
  const ingress = new SlackIngress({ db, config, isBotEnabled: () => enabled });
  return {
    dir,
    db,
    config,
    ingress,
    setEnabled(value: boolean) {
      enabled = value;
    },
    close() {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

describe("commit-before-ack ingress", () => {
  test("stores the job before acknowledging and deduplicates redelivery", async () => {
    const h = setup();
    const body = mention("Ev1", "<@UBOTLOCAL> 안녕", "1700000000.000001");
    const acks: number[] = [];
    const ack = async () => {
      acks.push(jobCount(h.db));
    };
    assert.equal((await h.ingress.receive(body, ack)).kind, "queued");
    assert.equal((await h.ingress.receive(body, ack)).kind, "duplicate");
    assert.deepEqual(acks, [1, 1], "every ack must observe the committed row");
    assert.equal(h.ingress.counts.queued, 1);
    assert.equal(h.ingress.counts.duplicate, 1);
    h.close();
  });

  test("storage failure sends no ack and surfaces the error", async () => {
    const h = setup();
    h.db.exec("CREATE TRIGGER fail_jobs BEFORE INSERT ON jobs BEGIN SELECT RAISE(ABORT, 'synthetic_failure'); END");
    let acks = 0;
    await assert.rejects(
      h.ingress.receive(mention("Ev2", "<@UBOTLOCAL> x", "1700000000.000002"), async () => {
        acks += 1;
      }),
      /synthetic_failure/,
    );
    assert.equal(acks, 0);
    assert.equal(jobCount(h.db), 0);
    assert.equal(h.ingress.counts.storeFailures, 1);
    h.close();
  });

  test("non-matching payloads are acknowledged without a row", async () => {
    const h = setup();
    let acks = 0;
    const ack = async () => {
      acks += 1;
    };
    const otherChannel = mention("Ev3", "<@UBOTLOCAL> x", "1700000000.000003");
    otherChannel.event.channel = "COTHER";
    const otherBot = mention("Ev4", "<@UOTHERBOT> x", "1700000000.000004");
    const fromBot = { ...mention("Ev5", "<@UBOTLOCAL> x", "1700000000.000005"), event: { ...mention("Ev5", "<@UBOTLOCAL> x", "1700000000.000005").event, bot_id: "B1" } };
    const otherApp = { ...mention("Ev6", "<@UBOTLOCAL> x", "1700000000.000006"), api_app_id: "AOTHER" };
    const badTs = mention("Ev7", "<@UBOTLOCAL> x", "not-a-ts");
    for (const body of [otherChannel, otherBot, fromBot, otherApp, badTs, null, "string", { type: "event_callback" }]) {
      const result = await h.ingress.receive(body, ack);
      assert.ok(result.kind === "ignored" || result.kind === "invalid", `${JSON.stringify(body)} -> ${result.kind}`);
    }
    assert.equal(acks, 8);
    assert.equal(jobCount(h.db), 0);
    h.close();
  });

  test("url_verification is answered with the challenge and nothing stored", async () => {
    const h = setup();
    const result = await h.ingress.receive({ type: "url_verification", challenge: "abc" }, async () => {});
    assert.equal(result.kind, "challenge");
    assert.equal(result.challenge, "abc");
    assert.equal(jobCount(h.db), 0);
    h.close();
  });

  test("disabled bot acknowledges without storing", async () => {
    const h = setup(false);
    let acks = 0;
    const result = await h.ingress.receive(mention("Ev8", "<@UBOTLOCAL> x", "1700000000.000008"), async () => {
      acks += 1;
    });
    assert.equal(result.kind, "disabled");
    assert.equal(acks, 1);
    assert.equal(jobCount(h.db), 0);
    h.setEnabled(true);
    assert.equal((await h.ingress.receive(mention("Ev8", "<@UBOTLOCAL> x", "1700000000.000008"), async () => {})).kind, "queued");
    h.close();
  });

  test("ack failure after commit leaves the row; redelivery is a duplicate", async () => {
    const h = setup();
    const body = mention("Ev9", "<@UBOTLOCAL> x", "1700000000.000009");
    await assert.rejects(
      h.ingress.receive(body, async () => {
        throw new Error("ack_failed");
      }),
      /ack_failed/,
    );
    assert.equal(jobCount(h.db), 1);
    assert.equal((await h.ingress.receive(body, async () => {})).kind, "duplicate");
    h.close();
  });

  test("thread replies keep the root ts and ignore unrelated second mention", async () => {
    const h = setup();
    const reply = mention("Ev10", "<@UBOTLOCAL> 두 번째", "1700000000.000020", "1700000000.000010");
    assert.equal((await h.ingress.receive(reply, async () => {})).kind, "queued");
    const row = h.db.get<{ root_ts: string; event_ts: string; question: string }>(`SELECT root_ts, event_ts, question FROM jobs`);
    assert.equal(row?.root_ts, "1700000000.000010");
    assert.equal(row?.event_ts, "1700000000.000020");
    assert.equal(row?.question, "두 번째");
    h.close();
  });

  test("committed job survives a process kill before the ack", () => {
    const dir = tempDir("alice-kill-");
    try {
      const fixture = fileURLToPath(new URL("./fixtures/ingress-kill.ts", import.meta.url));
      const child = spawnSync(process.execPath, ["--experimental-strip-types", fixture, dir], { encoding: "utf8", timeout: 10000 });
      assert.equal(child.error, undefined);
      assert.equal(child.signal, "SIGKILL", child.stderr);
      const db = new DatabaseSync(path.join(dir, "alice-bot.sqlite"));
      try {
        assert.equal((db.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check, "ok");
        assert.equal((db.prepare("SELECT COUNT(*) AS n FROM jobs").get() as { n: number }).n, 1);
        assert.equal((db.prepare("SELECT COUNT(*) AS n FROM queue_jobs").get() as { n: number }).n, 1);
      } finally {
        db.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
