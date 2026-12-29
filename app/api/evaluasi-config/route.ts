import { NextResponse } from "next/server";
import { getEvaluasiConfig } from "@/lib/evaluasi-repository";

export async function GET() {
  try {
    const config = await getEvaluasiConfig();
    return NextResponse.json({
      success: true,
      data: config,
    });
  } catch (error) {
    console.error("[EVALUASI CONFIG GET] Error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal memuat konfigurasi evaluasi pelatihan.",
      },
      { status: 500 }
    );
  }
}
