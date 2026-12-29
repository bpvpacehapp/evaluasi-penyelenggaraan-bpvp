import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface CfD1PreparedStatement {
  bind(...values: unknown[]): CfD1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

export interface CfD1Database {
  prepare(query: string): CfD1PreparedStatement;
  batch(statements: CfD1PreparedStatement[]): Promise<unknown[]>;
}

export interface CloudflareBindings {
  DB?: CfD1Database;
}

export async function getCloudflareBindings(): Promise<CloudflareBindings | null> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = ctx.env as unknown as CloudflareBindings | undefined;
    if (env && env.DB) {
      return env;
    }
    return null;
  } catch {
    return null;
  }
}

let d1EvaluasiTablesEnsured = false;

export async function ensureD1EvaluasiTables(db: CfD1Database): Promise<void> {
  if (d1EvaluasiTablesEnsured) return;

  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS evaluasi_configs (
        id TEXT PRIMARY KEY,
        payload_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS evaluasi_submissions (
        id TEXT PRIMARY KEY,
        evaluasi_paket_id TEXT NOT NULL,
        evaluasi_paket_nama TEXT NOT NULL,
        paket_id TEXT NOT NULL,
        paket_pelatihan_program_id TEXT NOT NULL,
        nama_paket TEXT NOT NULL,
        nama_program_lengkap TEXT NOT NULL,
        nama_lokasi TEXT NOT NULL,
        pendaftaran_json TEXT NOT NULL,
        program_json TEXT NOT NULL,
        instruktur_json TEXT NOT NULL,
        penyelenggaraan_json TEXT NOT NULL,
        skor_total INTEGER,
        idempotency_key TEXT UNIQUE,
        created_at TEXT NOT NULL
      )`
    ),
    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_evaluasi_submissions_paket_soal
       ON evaluasi_submissions (evaluasi_paket_id)`
    ),
    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_evaluasi_submissions_paket_id
       ON evaluasi_submissions (paket_id)`
    ),
    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_evaluasi_submissions_program_id
       ON evaluasi_submissions (paket_pelatihan_program_id)`
    ),
    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_evaluasi_submissions_created_at
       ON evaluasi_submissions (created_at)`
    ),
  ]);

  d1EvaluasiTablesEnsured = true;
}
