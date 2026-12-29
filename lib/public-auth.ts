import { NextRequest, NextResponse } from "next/server";

export function verifyEvaluasiApiKey(req: NextRequest): NextResponse | null {
  const expected =
    process.env.EVALUASI_API_KEY?.trim() ||
    process.env.DAFTAR_ULANG_API_KEY?.trim() ||
    process.env.EXTERNAL_API_KEY?.trim();
  if (!expected) {
    return null;
  }

  const xApiKey = req.headers.get("x-api-key")?.trim();
  const authHeader = req.headers.get("authorization")?.trim();
  const bearer =
    authHeader && authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";

  if (xApiKey === expected || bearer === expected) {
    return null;
  }

  return NextResponse.json(
    {
      success: false,
      message: "API Key tidak valid atau tidak ditemukan.",
    },
    { status: 401 }
  );
}

export function getTodayWibDateStr(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function addDaysDateOnly(dateStr: string, days: number): string {
  const base = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) return dateStr;
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export function formatDateTimeWibDdMmYyyy(date: Date): string {
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  return `${get("day")}/${get("month")}/${get("year")} ${get("hour")}:${get("minute")}:${get("second")} WIB`;
}

export function computeEvaluasiWindow(
  tglSelesaiPelatihan: string | null | undefined,
  durasiHariSetelahSelesai: number,
  todayWib: string = getTodayWibDateStr(),
  durasiHariSebelumSelesai = 5
): {
  evaluasiMulai: string | null;
  evaluasiAkhir: string | null;
  statusEvaluasi: "BELUM_SELESAI" | "DIBUKA" | "DITUTUP";
  isEvaluasiAktif: boolean;
} {
  if (!tglSelesaiPelatihan) {
    return {
      evaluasiMulai: null,
      evaluasiAkhir: null,
      statusEvaluasi: "BELUM_SELESAI",
      isEvaluasiAktif: false,
    };
  }

  const before = Math.max(0, Math.floor(durasiHariSebelumSelesai ?? 5));
  const after = Math.max(0, Math.floor(durasiHariSetelahSelesai ?? 5));
  const evaluasiMulai = addDaysDateOnly(tglSelesaiPelatihan, -before);
  const evaluasiAkhir = addDaysDateOnly(tglSelesaiPelatihan, after);

  if (todayWib < evaluasiMulai) {
    return {
      evaluasiMulai,
      evaluasiAkhir,
      statusEvaluasi: "BELUM_SELESAI",
      isEvaluasiAktif: false,
    };
  }
  if (todayWib > evaluasiAkhir) {
    return {
      evaluasiMulai,
      evaluasiAkhir,
      statusEvaluasi: "DITUTUP",
      isEvaluasiAktif: false,
    };
  }
  return {
    evaluasiMulai,
    evaluasiAkhir,
    statusEvaluasi: "DIBUKA",
    isEvaluasiAktif: true,
  };
}
