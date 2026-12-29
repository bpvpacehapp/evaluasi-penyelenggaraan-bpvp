import { NextRequest, NextResponse } from "next/server";
import { listEvaluasiSubmissions } from "@/lib/evaluasi-repository";
import { verifyEvaluasiApiKey } from "@/lib/public-auth";

export async function GET(req: NextRequest) {
  const authError = verifyEvaluasiApiKey(req);
  if (authError) return authError;

  try {
    const sp = req.nextUrl.searchParams;
    const paketId = sp.get("paketId")?.trim() || undefined;
    const paketPelatihanProgramId =
      sp.get("paketPelatihanProgramId")?.trim() || undefined;
    const evaluasiPaketId = sp.get("evaluasiPaketId")?.trim() || undefined;
    const page = Math.max(1, Number(sp.get("page") || "1") || 1);
    const limit = Math.min(
      200,
      Math.max(1, Number(sp.get("limit") || "50") || 50)
    );

    const { total, data } = await listEvaluasiSubmissions({
      paketId,
      paketPelatihanProgramId,
      evaluasiPaketId,
      page,
      limit,
    });

    return NextResponse.json({
      success: true,
      total,
      page,
      limit,
      data,
    });
  } catch (error) {
    console.error("[PUBLIC EVALUASI GET] Error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data hasil evaluasi pelatihan.",
      },
      { status: 500 }
    );
  }
}
