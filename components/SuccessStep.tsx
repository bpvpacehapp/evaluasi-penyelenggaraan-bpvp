"use client";

import { CheckCircle2, RotateCcw } from "lucide-react";
import type { EvaluasiSubmissionSuccess } from "@/lib/types";

interface SuccessStepProps {
  result: EvaluasiSubmissionSuccess;
  onRestart: () => void;
}

export function SuccessStep({ result, onRestart }: SuccessStepProps) {
  return (
    <div className="space-y-5 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
        <CheckCircle2 className="h-8 w-8" />
      </div>

      <div className="space-y-1.5">
        <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
          Terima Kasih! Evaluasi Berhasil Dikirim
        </h2>
        <p className="mx-auto max-w-md text-sm text-slate-700">
          Masukan dan penilaian Anda telah tersimpan untuk peningkatan mutu
          penyelenggaraan pelatihan vokasi di BPVP Banda Aceh.
        </p>
      </div>

      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-left text-sm">
        <dl className="space-y-2">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-600">Instrumen Evaluasi</dt>
            <dd className="text-right font-semibold text-slate-900">
              {result.evaluasiPaketNama}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-600">Paket Pelatihan</dt>
            <dd className="text-right font-medium text-slate-800">
              {result.namaPaket}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-600">Program</dt>
            <dd className="text-right font-medium text-slate-800">
              {result.namaProgramLengkap}
            </dd>
          </div>
          {result.namaLokasi && (
            <div className="flex justify-between gap-4">
              <dt className="text-slate-600">Lokasi</dt>
              <dd className="text-right font-medium text-slate-800">
                {result.namaLokasi}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-4 border-t border-slate-200 pt-2">
            <dt className="text-slate-600">Waktu Kirim</dt>
            <dd className="text-right font-medium text-slate-800">
              {result.createdAtWib}
            </dd>
          </div>
        </dl>
      </div>

      <div className="pt-1">
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Isi Evaluasi Lainnya</span>
        </button>
      </div>
    </div>
  );
}
