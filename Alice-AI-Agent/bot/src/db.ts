import { chmodSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export type SqlValue = string | number | bigint | null | Uint8Array;

export type RunResult = {
  changes: number;
  lastInsertRowid: number | bigint;
};

export type OpenDatabaseOptions = {
  busyTimeoutMs?: number;
  exclusive?: boolean;
};

export class LocalDb {
  readonly raw: DatabaseSync;

  constructor(filePath: string, busyTimeoutMs = 5000) {
    this.raw = new DatabaseSync(filePath);
    this.raw.exec(`PRAGMA busy_timeout = ${Math.max(0, Math.floor(busyTimeoutMs))}`);
    this.raw.exec("PRAGMA foreign_keys = ON");
    this.raw.exec("PRAGMA journal_mode = WAL");
    // Message text lives here: owner-only, including the WAL/SHM side files.
    for (const suffix of ["", "-wal", "-shm"]) {
      try {
        chmodSync(`${filePath}${suffix}`, 0o600);
      } catch {
        // side file may not exist yet; SQLite creates it with the umask below
      }
    }
  }

  exec(sql: string): void {
    this.raw.exec(sql);
  }

  run(sql: string, params: SqlValue[] = []): RunResult {
    const result = this.raw.prepare(sql).run(...params);
    return {
      changes: Number(result.changes ?? 0),
      lastInsertRowid: result.lastInsertRowid ?? 0,
    };
  }

  get<T>(sql: string, params: SqlValue[] = []): T | null {
    const row = this.raw.prepare(sql).get(...params);
    return (row as T | undefined) ?? null;
  }

  all<T>(sql: string, params: SqlValue[] = []): T[] {
    return this.raw.prepare(sql).all(...params) as T[];
  }

  transaction<T>(fn: () => T): T {
    this.raw.exec("BEGIN IMMEDIATE");
    try {
      const value = fn();
      this.raw.exec("COMMIT");
      return value;
    } catch (error) {
      this.raw.exec("ROLLBACK");
      throw error;
    }
  }

  close(): void {
    this.raw.close();
  }
}

function isLockedError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.message.includes("database is locked") || error.message.includes("SQLITE_BUSY"))
  );
}

export function acquireExclusiveRuntimeLock(db: LocalDb): void {
  db.exec("PRAGMA busy_timeout = 0");
  db.exec("PRAGMA locking_mode = EXCLUSIVE");
  db.exec("BEGIN EXCLUSIVE");
  db.exec("COMMIT");
  db.exec("PRAGMA busy_timeout = 5000");
}

export function openDatabase(
  dataDir: string,
  schemaPath: string,
  options: OpenDatabaseOptions = {},
): LocalDb {
  mkdirSync(dataDir, { recursive: true });
  const filePath = path.join(dataDir, "alice-bot.sqlite");
  const schema = readFileSync(schemaPath, "utf8");
  const busyTimeoutMs = options.busyTimeoutMs ?? 5000;
  const attempts = options.exclusive ? 1 : 8;
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    let db: LocalDb | undefined;
    try {
      db = new LocalDb(filePath, busyTimeoutMs);
      db.exec(schema);
      if (options.exclusive) acquireExclusiveRuntimeLock(db);
      return db;
    } catch (error) {
      db?.close();
      lastError = error;
      if (options.exclusive && isLockedError(error)) {
        throw new Error("instance_already_running");
      }
      if (!isLockedError(error)) throw error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("database_open_failed");
}
