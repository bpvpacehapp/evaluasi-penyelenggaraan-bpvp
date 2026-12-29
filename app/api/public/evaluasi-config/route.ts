import { NextRequest, NextResponse } from "next/server";
import { saveEvaluasiConfig } from "@/lib/evaluasi-repository";
import { verifyEvaluasiApiKey } from "@/lib/public-auth";
import type { EvaluasiConfigPayload } from "@/lib/types";

export async function PUT(req: NextRequest) {
  const authError = verifyEvaluasiApiKey(req);
  if (authError) return authError;

  try {
    const body = (await req.json()) as Partial<EvaluasiConfigPayload>;
    if (
      typeof body.durasiHariSetelahSelesai !== "number" ||
      !Array.isArray(body.activePakets) ||
      !Array.isArray(body.programs)
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Payload konfigurasi evaluasi tidak valid (durasiHariSetelahSelesai, activePakets, programs wajib diisi).",
        },
        { status: 400 }
      );
    }

    const payload: EvaluasiConfigPayload = {
      isFormAktif: body.isFormAktif !== false,
      durasiHariSebelumSelesai:
        typeof body.durasiHariSebelumSelesai === "number"
          ? Math.max(0, Math.floor(body.durasiHariSebelumSelesai))
          : 5,
      durasiHariSetelahSelesai: Math.max(
        0,
        Math.floor(body.durasiHariSetelahSelesai)
      ),
      activePakets: body.activePakets,
      programs: body.programs,
      syncedAt: body.syncedAt || new Date().toISOString(),
    };

    await saveEvaluasiConfig(payload);

    return NextResponse.json({
      success: true,
      message: `Konfigurasi evaluasi (${payload.activePakets.length} paket soal aktif, ${payload.programs.length} program) berhasil disinkronkan.`,
      totalPakets: payload.activePakets.length,
      totalPrograms: payload.programs.length,
    });
  } catch (error) {
    console.error("[PUBLIC EVALUASI CONFIG PUT] Error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal menyimpan konfigurasi evaluasi pelatihan.",
      },
      { status: 500 }
    );
  }
}
