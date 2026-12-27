// Local-only SQLite backup (D9). One call = one timestamped folder under
// BACKUP_DIR holding an online copy of the database (node:sqlite backup API,
// consistent while the bot keeps running) plus the encrypted secrets file.
// The data key (runtime.secrets.key) is deliberately NOT included: a backup
// that carries both the ciphertext and its key is a plaintext copy of every
// token. Restore is manual and documented in doc/05; this module never writes
// into the live data directory.
import { createHash } from "node:crypto";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { backup as sqliteBackup } from "node:sqlite";
import type { LocalConfig } from "./config.ts";
import type { LocalDb } from "./db.ts";
import { logEvent } from "./log.ts";
import { secretsPath } from "./secrets.ts";

export const SQLITE_FILE = "alice-bot.sqlite";
export const SECRETS_FILE = "runtime.secrets.enc";
export const KEY_FILE = "runtime.secrets.key";
const MANIFEST = "manifest.json";
const MAX_LISTED = 50;

export type BackupFile = { name: string; bytes: number; sha256: string };
export type BackupManifest = {
  id: string;
  createdAt: string;
  bot: string;
  provider: string;
  files: BackupFile[];
  /** Always lists the key file: the reader must know the backup is useless without it. */
  excluded: string[];
};

export function sqlitePath(dataDir: string): string {
  return path.join(dataDir, SQLITE_FILE);
}

function stamp(nowMs: number): string {
  return new Date(nowMs).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function safeName(value: string): string {
  const cleaned = value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return cleaned.length > 0 ? cleaned.slice(0, 40) : "bot";
}

function sha256(file: string): string {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function describe(dir: string, name: string): BackupFile {
  const file = path.join(dir, name);
  return { name, bytes: statSync(file).size, sha256: sha256(file) };
}

let inFlight = false;

export function backupInProgress(): boolean {
  return inFlight;
}

export async function createBackup(db: LocalDb, config: LocalConfig, nowMs = Date.now()): Promise<BackupManifest> {
  if (inFlight) throw new Error("backup_in_progress");
  inFlight = true;
  try {
    mkdirSync(config.backupDir, { recursive: true, mode: 0o700 });
    const base = `${safeName(config.botName)}-${stamp(nowMs)}`;
    let id = base;
    for (let n = 2; existsSync(path.join(config.backupDir, id)); n += 1) id = `${base}-${n}`;
    const dir = path.join(config.backupDir, id);
    mkdirSync(dir, { mode: 0o700 });

    // Online, page-level copy: consistent snapshot without stopping the worker.
    await sqliteBackup(db.raw, path.join(dir, SQLITE_FILE));
    chmodSync(path.join(dir, SQLITE_FILE), 0o600);
    const files: BackupFile[] = [describe(dir, SQLITE_FILE)];

    const enc = secretsPath(config.dataDir);
    if (existsSync(enc)) {
      copyFileSync(enc, path.join(dir, SECRETS_FILE));
      chmodSync(path.join(dir, SECRETS_FILE), 0o600);
      files.push(describe(dir, SECRETS_FILE));
    }

    const manifest: BackupManifest = {
      id,
      createdAt: new Date(nowMs).toISOString(),
      bot: config.botName,
      provider: config.provider,
      files,
      excluded: [KEY_FILE],
    };
    writeFileSync(path.join(dir, MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`, { mode: 0o600 });
    pruneBackups(config);
    logEvent("backup_created", { status: id });
    return manifest;
  } finally {
    inFlight = false;
  }
}

function readManifest(dir: string): BackupManifest | null {
  try {
    const parsed = JSON.parse(readFileSync(path.join(dir, MANIFEST), "utf8")) as BackupManifest;
    return typeof parsed.id === "string" && typeof parsed.createdAt === "string" ? parsed : null;
  } catch {
    return null;
  }
}

/** Newest first. Only folders that carry a manifest written by us are listed. */
export function listBackups(config: LocalConfig): BackupManifest[] {
  if (!existsSync(config.backupDir)) return [];
  const found: BackupManifest[] = [];
  for (const entry of readdirSync(config.backupDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const manifest = readManifest(path.join(config.backupDir, entry.name));
    if (manifest && manifest.id === entry.name) found.push(manifest);
  }
  // newest first; same-second backups get a numeric suffix, so the id breaks ties
  found.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : a.id < b.id ? 1 : a.id > b.id ? -1 : 0));
  return found.slice(0, MAX_LISTED);
}

/** Keeps the newest BACKUP_KEEP manifests; never touches a folder without one. */
export function pruneBackups(config: LocalConfig): string[] {
  const removed: string[] = [];
  for (const old of listBackups(config).slice(config.backupKeep)) {
    rmSync(path.join(config.backupDir, old.id), { recursive: true, force: true });
    removed.push(old.id);
  }
  return removed;
}

// ---- Offline helpers kept from the candidate runtime (used by its tests and
// by the manual restore procedure in doc/05). They operate on a closed or
// quiescent database; the live path is createBackup above.
function sqlQuote(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

function removeSqliteFiles(filePath: string): void {
  for (const suffix of ["", "-wal", "-shm"]) {
    const file = `${filePath}${suffix}`;
    if (existsSync(file)) rmSync(file);
  }
}

export function backupDatabase(db: LocalDb, _dataDir: string, destPath: string): void {
  mkdirSync(path.dirname(destPath), { recursive: true });
  removeSqliteFiles(destPath);
  db.exec(`VACUUM INTO ${sqlQuote(destPath)}`);
  if (!existsSync(destPath)) throw new Error("backup_missing");
}

export function restoreDatabase(dataDir: string, backupPath: string): void {
  if (!existsSync(backupPath)) throw new Error("backup_missing");
  mkdirSync(dataDir, { recursive: true });
  const dest = sqlitePath(dataDir);
  removeSqliteFiles(dest);
  copyFileSync(backupPath, dest);
}
