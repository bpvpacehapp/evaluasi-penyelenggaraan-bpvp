CREATE TABLE IF NOT EXISTS evaluasi_configs (
  id TEXT PRIMARY KEY,
  payload_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS evaluasi_submissions (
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
);

CREATE INDEX IF NOT EXISTS idx_evaluasi_submissions_paket_soal
  ON evaluasi_submissions (evaluasi_paket_id);
CREATE INDEX IF NOT EXISTS idx_evaluasi_submissions_paket_id
  ON evaluasi_submissions (paket_id);
CREATE INDEX IF NOT EXISTS idx_evaluasi_submissions_program_id
  ON evaluasi_submissions (paket_pelatihan_program_id);
CREATE INDEX IF NOT EXISTS idx_evaluasi_submissions_created_at
  ON evaluasi_submissions (created_at);
