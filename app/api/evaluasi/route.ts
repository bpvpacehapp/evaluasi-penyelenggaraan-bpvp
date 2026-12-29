import { NextRequest, NextResponse } from "next/server";
import {
  getEvaluasiConfig,
  saveEvaluasiSubmission,
} from "@/lib/evaluasi-repository";
import {
  rawEvaluasiSubmissionSchema,
  validateFullEvaluasiSubmission,
} from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const rawIdempotencyKey = req.headers.get("x-idempotency-key")?.trim();
    const idempotencyKey =
      rawIdempotencyKey && rawIdempotencyKey.length <= 128
        ? rawIdempotencyKey
        : null;

    const body = await req.json();
    const parsed = rawEvaluasiSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ||
            "Data evaluasi tidak valid. Periksa kembali isian Anda.",
        },
        { status: 400 }
      );
    }

    const config = await getEvaluasiConfig();
    if (!config.isFormAktif) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Form evaluasi penyelenggaraan pelatihan sedang dinonaktifkan / belum dibuka.",
        },
        { status: 403 }
      );
    }

    const paketSoal = config.activePakets.find(
      (p) => p.id === parsed.data.evaluasiPaketId
    );
    if (!paketSoal) {
      return NextResponse.json(
        {
          success: false,
          message: "Paket soal evaluasi tidak ditemukan atau sudah tidak aktif.",
        },
        { status: 404 }
      );
    }

    const program = config.programs.find(
      (pr) =>
        pr.id === parsed.data.paketPelatihanProgramId &&
        pr.paketId === parsed.data.paketId
    );
    if (!program) {
      return NextResponse.json(
        {
          success: false,
          message: "Program pelatihan tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    if (!program.isEvaluasiAktif) {
      return NextResponse.json(
        {
          success: false,
          message:
            program.statusEvaluasi === "BELUM_SELESAI"
              ? `Evaluasi untuk program ini belum dibuka (mulai ${program.evaluasiMulai || "-"}).`
              : `Masa pengisian evaluasi untuk program ini sudah berakhir (${program.evaluasiAkhir || "-"}).`,
        },
        { status: 403 }
      );
    }

    const check = validateFullEvaluasiSubmission({
      paketSoal,
      program,
      submission: parsed.data,
    });

    if (!check.valid) {
      return NextResponse.json(
        {
          success: false,
          message: check.firstError || "Masih ada pertanyaan wajib yang belum diisi.",
        },
        { status: 400 }
      );
    }

    const result = await saveEvaluasiSubmission({
      evaluasiPaketId: paketSoal.id,
      evaluasiPaketNama: paketSoal.nama,
      program,
      pendaftaran: check.pendaftaran,
      programAnswers: check.programAnswers,
      instruktur: check.instruktur,
      penyelenggaraan: check.penyelenggaraan,
      skorTotal: check.skorTotal,
      idempotencyKey,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Evaluasi berhasil dikirim. Terima kasih atas masukan Anda.",
        data: result,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[EVALUASI POST] Error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan saat menyimpan evaluasi. Silakan coba lagi.",
      },
      { status: 500 }
    );
  }
}
