import { DatabaseSync } from 'node:sqlite';
import type { D1Database, D1PreparedStatement, D1Result } from '../src/worker_types.ts';

class Stmt implements D1PreparedStatement {
  db: DatabaseSync; query: string; values: unknown[];
  constructor(db: DatabaseSync, query: string, values: unknown[] = []) { this.db = db; this.query = query; this.values = values; }
  bind(...values: unknown[]): D1PreparedStatement {
    return new Stmt(this.db, this.query, values.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));
  }
  async first<T = Record<string, unknown>>(col?: string): Promise<T | null> {
    const row = this.db.prepare(this.query).get(...this.values as any[]) as any;
    if (!row) return null;
    return (col ? row[col] : row) as T;
  }
  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const rows = this.db.prepare(this.query).all(...this.values as any[]) as T[];
    return { success: true, results: rows, meta: { duration: 0, changes: 0, last_row_id: 0, changed_db: false, rows_read: rows.length, rows_written: 0 } };
  }
  async run(): Promise<D1Result> {
    const r = this.db.prepare(this.query).run(...this.values as any[]);
    return { success: true, results: [], meta: { duration: 0, last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes), changed_db: Number(r.changes) > 0, rows_read: 0, rows_written: Number(r.changes) } };
  }
}

export class D1Emulator implements D1Database {
  db: DatabaseSync;
  constructor(path = ':memory:') { this.db = new DatabaseSync(path); this.db.exec('PRAGMA foreign_keys=ON'); }
  prepare(query: string): D1PreparedStatement { return new Stmt(this.db, query); }
  async batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const out: D1Result<T>[] = [];
      for (const s of statements) {
        const st = s as Stmt;
        out.push(/^\s*(select|with|pragma)\b/i.test(st.query) ? await st.all<T>() : await st.run());
      }
      this.db.exec('COMMIT');
      return out;
    } catch (e) { this.db.exec('ROLLBACK'); throw e; }
  }
  close() { this.db.close(); }
}
