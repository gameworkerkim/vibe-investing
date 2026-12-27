import assert from "node:assert/strict";
import { existsSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { KEY_FILE, SECRETS_FILE, SQLITE_FILE, createBackup, listBackups, pruneBackups } from "../src/backup.ts";
import { LocalDb } from "../src/db.ts";
import { loadSecrets } from "../src/secrets.ts";
import { startServer } from "../src/server.ts";
import { openTestDb, tempDir, testConfig, writeFakeSecrets } from "./helpers.ts";

async function csrfPair(base: string) {
  const res = await fetch(`${base}/api/csrf`);
  const data = (await res.json()) as { csrf: string };
  return { token: data.csrf, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "" };
}

describe("D9 backup: online SQLite copy + secrets.enc, never the key", () => {
  test("createBackup writes a manifest-described folder; the key file is excluded; the copy opens", async () => {
    const dir = tempDir("alice-bak-");
    writeFakeSecrets(dir);
    const config = testConfig(dir, { BOT_NAME: "Alice Test/Bot", BACKUP_KEEP: "2" });
    const db = openTestDb(dir);
    try {
      loadSecrets(dir); // migrates plaintext -> runtime.secrets.enc + runtime.secrets.key
      assert.ok(existsSync(path.join(dir, SECRETS_FILE)) && existsSync(path.join(dir, KEY_FILE)));
      db.run(`INSERT INTO settings (key, value) VALUES ('marker', 'present')`);

      const t0 = Date.UTC(2026, 11, 27, 15, 0, 0);
      const m = await createBackup(db, config, t0);
      assert.equal(m.id, "alice-test-bot-20261227T150000Z");
      assert.equal(m.bot, "Alice Test/Bot");
      assert.deepEqual(m.excluded, [KEY_FILE]);
      assert.deepEqual(m.files.map((f) => f.name), [SQLITE_FILE, SECRETS_FILE]);
      for (const f of m.files) assert.match(f.sha256, /^[0-9a-f]{64}$/);

      const folder = path.join(config.backupDir, m.id);
      assert.deepEqual(readdirSync(folder).sort(), [SQLITE_FILE, "manifest.json", SECRETS_FILE].sort());
      assert.equal(existsSync(path.join(folder, KEY_FILE)), false, "key must never be copied");
      assert.equal(statSync(folder).mode & 0o777, 0o700);
      assert.equal(statSync(path.join(folder, SQLITE_FILE)).mode & 0o777, 0o600);

      // the copy is a consistent, openable database with the live data
      const copy = new LocalDb(path.join(folder, SQLITE_FILE));
      try {
        assert.equal(copy.get<{ value: string }>(`SELECT value FROM settings WHERE key = 'marker'`)?.value, "present");
      } finally {
        copy.close();
      }

      // same second -> suffixed id, not a clobber
      const again = await createBackup(db, config, t0);
      assert.equal(again.id, "alice-test-bot-20261227T150000Z-2");

      // retention: newest BACKUP_KEEP remain, listing is newest first
      const m3 = await createBackup(db, config, t0 + 60_000);
      const ids = listBackups(config).map((b) => b.id);
      assert.deepEqual(ids, [m3.id, again.id]);
      assert.equal(existsSync(folder), false, "oldest pruned");
      assert.deepEqual(pruneBackups(config), []);
    } finally {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("local listener: POST /api/admin/backup needs CSRF and returns the manifest; GET lists", async () => {
    const dir = tempDir("alice-bak-srv-");
    writeFakeSecrets(dir);
    const server = await startServer(testConfig(dir, { BACKUP_KEEP: "3" }));
    try {
      const noCsrf = await fetch(`${server.url}/api/admin/backup`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      assert.equal(noCsrf.status, 403);
      const csrf = await csrfPair(server.url);
      const res = await fetch(`${server.url}/api/admin/backup`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": csrf.token, cookie: csrf.cookie },
        body: "{}",
      });
      assert.equal(res.status, 200);
      const data = (await res.json()) as { ok: boolean; backup: { id: string; files: { name: string }[]; excluded: string[] }; backups: unknown[] };
      assert.equal(data.ok, true);
      assert.ok(data.backup.files.some((f) => f.name === SQLITE_FILE));
      assert.deepEqual(data.backup.excluded, [KEY_FILE]);
      assert.equal(data.backups.length, 1);
      const list = (await (await fetch(`${server.url}/api/admin/backups`)).json()) as { backups: { id: string }[]; keep: number };
      assert.equal(list.keep, 3);
      assert.equal(list.backups[0]?.id, data.backup.id);
    } finally {
      await server.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
