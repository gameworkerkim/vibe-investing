import { copyFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import type { LocalDb } from "./db.ts";

export function sqlitePath(dataDir: string): string {
  return path.join(dataDir, "alice-bot.sqlite");
}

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
