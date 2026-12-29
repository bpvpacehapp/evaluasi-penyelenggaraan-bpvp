import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { ensureD1EvaluasiTables, getCloudflareBindings } from "./cloudflare";
import { prisma } from "./prisma";
import {
  computeEvaluasiWindow,
  formatDateTimeWibDdMmYyyy,
  getTodayWibDateStr,
} from "./public-auth";
import type {
  EvaluasiAnswerEntry,
  EvaluasiConfigPayload,
  EvaluasiInstrukturResponseEntry,
  EvaluasiProgramItem,
  EvaluasiSubmissionSuccess,
} from "./types";

const CONFIG_ROW_ID = "active_config";

async function getActiveD1Database() {
  const target = (process.env.EVALUASI_TARGET || "").trim().toLowerCase();
  if (target === "local") {
    return null;
  }
  const cf = await getCloudflareBindings();
  return cf?.DB ?? null;
}

export async function getEvaluasiConfig(): Promise<EvaluasiConfigPayload> {
  const d1 = await getActiveD1Database();
  let rawJson = "";

  if (d1) {
    await ensureD1EvaluasiTables(d1);
    const row = await d1.prepare(
      "SELECT payload_json FROM evaluasi_configs WHERE id = ?1 LIMIT 1"
    )
      .bind(CONFIG_ROW_ID)
      .first<{ payload_json: string }>();
    rawJson = row?.payload_json ?? "";
  } else {
    const row = await prisma.evaluasiConfig.findUnique({
      where: { id: CONFIG_ROW_ID },
      select: { payloadJson: true },
    });
    rawJson = row?.payloadJson ?? "";
  }

  if (!rawJson) {
    return {
      isFormAktif: true,
      durasiHariSebelumSelesai: 5,
      durasiHariSetelahSelesai: 5,
      activePakets: [],
      programs: [],
      syncedAt: "",
    };
  }

  const parsed = JSON.parse(rawJson) as Partial<EvaluasiConfigPayload>;
  const isFormAktif = parsed.isFormAktif !== false;
  const durasiSebelum = Math.max(
    0,
    Number.isFinite(Number(parsed.durasiHariSebelumSelesai))
      ? Number(parsed.durasiHariSebelumSelesai)
      : 5
  );
  const durasiSetelah = Math.max(
    0,
    Number.isFinite(Number(parsed.durasiHariSetelahSelesai))
      ? Number(parsed.durasiHariSetelahSelesai)
      : 5
  );
  const todayWib = getTodayWibDateStr();

  const programs: EvaluasiProgramItem[] = (parsed.programs ?? []).map((p) => {
    const win = computeEvaluasiWindow(
      p.tglSelesaiPelatihan,
      durasiSetelah,
      todayWib,
      durasiSebelum
    );
    return {
      ...p,
      ...win,
    };
  });

  return {
    isFormAktif,
    durasiHariSebelumSelesai: durasiSebelum,
    durasiHariSetelahSelesai: durasiSetelah,
    activePakets: parsed.activePakets ?? [],
    programs,
    syncedAt: parsed.syncedAt ?? "",
  };
}

export async function saveEvaluasiConfig(
  payload: EvaluasiConfigPayload
): Promise<void> {
  const d1 = await getActiveD1Database();
  const serialized = JSON.stringify(payload);
  const nowIso = new Date().toISOString();

  if (d1) {
    await ensureD1EvaluasiTables(d1);
    await d1.prepare(
      `INSERT INTO evaluasi_configs (id, payload_json, updated_at)
       VALUES (?1, ?2, ?3)
       ON CONFLICT(id) DO UPDATE SET
         payload_json = excluded.payload_json,
         updated_at = excluded.updated_at`
    )
      .bind(CONFIG_ROW_ID, serialized, nowIso)
      .run();
    return;
  }

  await prisma.evaluasiConfig.upsert({
    where: { id: CONFIG_ROW_ID },
    create: { id: CONFIG_ROW_ID, payloadJson: serialized },
    update: { payloadJson: serialized },
  });
}

export interface PersistEvaluasiInput {
  evaluasiPaketId: string;
  evaluasiPaketNama: string;
  program: EvaluasiProgramItem;
  pendaftaran: EvaluasiAnswerEntry[];
  programAnswers: EvaluasiAnswerEntry[];
  instruktur: EvaluasiInstrukturResponseEntry[];
  penyelenggaraan: EvaluasiAnswerEntry[];
  skorTotal: number | null;
  idempotencyKey: string | null;
}

export async function saveEvaluasiSubmission(
  input: PersistEvaluasiInput
): Promise<EvaluasiSubmissionSuccess> {
  const d1 = await getActiveD1Database();
  const target = (process.env.EVALUASI_TARGET || "local").trim().toLowerCase();

  if (d1 || target === "cloudflare") {
    if (!d1) {
      throw new Error("Binding Cloudflare D1 (DB) belum tersedia.");
    }
    await ensureD1EvaluasiTables(d1);

    if (input.idempotencyKey) {
      const existing = await d1.prepare(
        `SELECT evaluasi_paket_nama, nama_paket, nama_program_lengkap, nama_lokasi, created_at
         FROM evaluasi_submissions WHERE idempotency_key = ?1 LIMIT 1`
      )
        .bind(input.idempotencyKey)
        .first<{
          evaluasi_paket_nama: string;
          nama_paket: string;
          nama_program_lengkap: string;
          nama_lokasi: string;
          created_at: string;
        }>();

      if (existing) {
        return {
          evaluasiPaketNama: existing.evaluasi_paket_nama,
          namaPaket: existing.nama_paket,
          namaProgramLengkap: existing.nama_program_lengkap,
          namaLokasi: existing.nama_lokasi,
          createdAtWib: formatDateTimeWibDdMmYyyy(new Date(existing.created_at)),
        };
      }
    }

    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();

    await d1.prepare(
      `INSERT INTO evaluasi_submissions (
        id, evaluasi_paket_id, evaluasi_paket_nama,
        paket_id, paket_pelatihan_program_id,
        nama_paket, nama_program_lengkap, nama_lokasi,
        pendaftaran_json, program_json, instruktur_json, penyelenggaraan_json,
        skor_total, idempotency_key, created_at
      ) VALUES (
        ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15
      )`
    )
      .bind(
        id,
        input.evaluasiPaketId,
        input.evaluasiPaketNama,
        input.program.paketId,
        input.program.id,
        input.program.namaPaket,
        input.program.namaProgramLengkap,
        input.program.namaLokasi,
        JSON.stringify(input.pendaftaran),
        JSON.stringify(input.programAnswers),
        JSON.stringify(input.instruktur),
        JSON.stringify(input.penyelenggaraan),
        input.skorTotal,
        input.idempotencyKey,
        nowIso
      )
      .run();

    return {
      evaluasiPaketNama: input.evaluasiPaketNama,
      namaPaket: input.program.namaPaket,
      namaProgramLengkap: input.program.namaProgramLengkap,
      namaLokasi: input.program.namaLokasi,
      createdAtWib: formatDateTimeWibDdMmYyyy(new Date(nowIso)),
    };
  }

  if (input.idempotencyKey) {
    const existing = await prisma.evaluasiSubmission.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (existing) {
      return {
        evaluasiPaketNama: existing.evaluasiPaketNama,
        namaPaket: existing.namaPaket,
        namaProgramLengkap: existing.namaProgramLengkap,
        namaLokasi: existing.namaLokasi,
        createdAtWib: formatDateTimeWibDdMmYyyy(existing.createdAt),
      };
    }
  }

  try {
    const created = await prisma.evaluasiSubmission.create({
      data: {
        evaluasiPaketId: input.evaluasiPaketId,
        evaluasiPaketNama: input.evaluasiPaketNama,
        paketId: input.program.paketId,
        paketPelatihanProgramId: input.program.id,
        namaPaket: input.program.namaPaket,
        namaProgramLengkap: input.program.namaProgramLengkap,
        namaLokasi: input.program.namaLokasi,
        pendaftaranJson: JSON.stringify(input.pendaftaran),
        programJson: JSON.stringify(input.programAnswers),
        instrukturJson: JSON.stringify(input.instruktur),
        penyelenggaraanJson: JSON.stringify(input.penyelenggaraan),
        skorTotal: input.skorTotal,
        idempotencyKey: input.idempotencyKey,
      },
    });

    return {
      evaluasiPaketNama: created.evaluasiPaketNama,
      namaPaket: created.namaPaket,
      namaProgramLengkap: created.namaProgramLengkap,
      namaLokasi: created.namaLokasi,
      createdAtWib: formatDateTimeWibDdMmYyyy(created.createdAt),
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002" &&
      input.idempotencyKey
    ) {
      const existing = await prisma.evaluasiSubmission.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
      });
      if (existing) {
        return {
          evaluasiPaketNama: existing.evaluasiPaketNama,
          namaPaket: existing.namaPaket,
          namaProgramLengkap: existing.namaProgramLengkap,
          namaLokasi: existing.namaLokasi,
          createdAtWib: formatDateTimeWibDdMmYyyy(existing.createdAt),
        };
      }
    }
    throw error;
  }
}

export async function listEvaluasiSubmissions(filters: {
  paketId?: string;
  paketPelatihanProgramId?: string;
  evaluasiPaketId?: string;
  page: number;
  limit: number;
}) {
  const { paketId, paketPelatihanProgramId, evaluasiPaketId, page, limit } =
    filters;
  const skip = (page - 1) * limit;
  const d1 = await getActiveD1Database();

  if (d1) {
    await ensureD1EvaluasiTables(d1);

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (paketId) {
      params.push(paketId);
      conditions.push(`paket_id = ?${params.length}`);
    }
    if (paketPelatihanProgramId) {
      params.push(paketPelatihanProgramId);
      conditions.push(`paket_pelatihan_program_id = ?${params.length}`);
    }
    if (evaluasiPaketId) {
      params.push(evaluasiPaketId);
      conditions.push(`evaluasi_paket_id = ?${params.length}`);
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRow = await d1.prepare(
      `SELECT COUNT(*) as total FROM evaluasi_submissions ${whereSql}`
    )
      .bind(...params)
      .first<{ total: number }>();
    const total = Number(countRow?.total ?? 0);

    const listParams = [...params, limit, skip];
    const { results } = await d1.prepare(
      `SELECT * FROM evaluasi_submissions ${whereSql}
       ORDER BY created_at DESC
       LIMIT ?${params.length + 1} OFFSET ?${params.length + 2}`
    )
      .bind(...listParams)
      .all<Record<string, unknown>>();

    const data = results.map((row) => {
      const createdAtDate = new Date(String(row.created_at));
      return {
        id: String(row.id),
        evaluasiPaketId: String(row.evaluasi_paket_id),
        evaluasiPaketNama: String(row.evaluasi_paket_nama),
        paketId: String(row.paket_id),
        paketPelatihanProgramId: String(row.paket_pelatihan_program_id),
        namaPaket: String(row.nama_paket),
        namaProgramLengkap: String(row.nama_program_lengkap),
        namaLokasi: String(row.nama_lokasi),
        pendaftaran: JSON.parse(String(row.pendaftaran_json || "[]")),
        program: JSON.parse(String(row.program_json || "[]")),
        instruktur: JSON.parse(String(row.instruktur_json || "[]")),
        penyelenggaraan: JSON.parse(String(row.penyelenggaraan_json || "[]")),
        skorTotal: row.skor_total != null ? Number(row.skor_total) : null,
        createdAt: formatDateTimeWibDdMmYyyy(createdAtDate),
        createdAtIso: createdAtDate.toISOString(),
      };
    });

    return { total, data };
  }

  const where: Prisma.EvaluasiSubmissionWhereInput = {};
  if (paketId) where.paketId = paketId;
  if (paketPelatihanProgramId) {
    where.paketPelatihanProgramId = paketPelatihanProgramId;
  }
  if (evaluasiPaketId) where.evaluasiPaketId = evaluasiPaketId;

  const [total, rows] = await Promise.all([
    prisma.evaluasiSubmission.count({ where }),
    prisma.evaluasiSubmission.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
  ]);

  const data = rows.map((row) => ({
    id: row.id,
    evaluasiPaketId: row.evaluasiPaketId,
    evaluasiPaketNama: row.evaluasiPaketNama,
    paketId: row.paketId,
    paketPelatihanProgramId: row.paketPelatihanProgramId,
    namaPaket: row.namaPaket,
    namaProgramLengkap: row.namaProgramLengkap,
    namaLokasi: row.namaLokasi,
    pendaftaran: JSON.parse(row.pendaftaranJson || "[]"),
    program: JSON.parse(row.programJson || "[]"),
    instruktur: JSON.parse(row.instrukturJson || "[]"),
    penyelenggaraan: JSON.parse(row.penyelenggaraanJson || "[]"),
    skorTotal: row.skorTotal,
    createdAt: formatDateTimeWibDdMmYyyy(row.createdAt),
    createdAtIso: row.createdAt.toISOString(),
  }));

  return { total, data };
}
