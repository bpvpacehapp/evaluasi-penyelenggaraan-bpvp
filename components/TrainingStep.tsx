"use client";

import { useMemo } from "react";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Info,
  Lock,
  MapPin,
  RefreshCw,
  Users,
} from "lucide-react";
import {
  SearchableCombobox,
  type ComboboxOptionItem,
} from "./SearchableCombobox";
import type {
  EvaluasiPaketSoalItem,
  EvaluasiProgramItem,
} from "@/lib/types";

interface TrainingStepProps {
  durasiHariSebelumSelesai: number;
  durasiHariSetelahSelesai: number;
  programs: EvaluasiProgramItem[];
  activePakets: EvaluasiPaketSoalItem[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  selectedTahun: string;
  onSelectTahun: (tahun: string) => void;
  selectedPaketId: string;
  onSelectPaket: (paketId: string) => void;
  selectedProgramId: string;
  onSelectProgram: (programId: string) => void;
  selectedEvaluasiPaketId: string;
  onSelectEvaluasiPaket: (evaluasiPaketId: string) => void;
  onNext: () => void;
}

function formatDateId(dateOnly: string | null | undefined): string {
  if (!dateOnly) return "-";
  const match = dateOnly.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateOnly;
  const [, y, m, d] = match;
  return `${d}/${m}/${y}`;
}

export function TrainingStep({
  durasiHariSebelumSelesai,
  durasiHariSetelahSelesai,
  programs,
  activePakets,
  loading,
  error,
  onRetry,
  selectedTahun,
  onSelectTahun,
  selectedPaketId,
  onSelectPaket,
  selectedProgramId,
  onSelectProgram,
  selectedEvaluasiPaketId,
  onSelectEvaluasiPaket,
  onNext,
}: TrainingStepProps) {
  const tahunOptions = useMemo<ComboboxOptionItem[]>(() => {
    const years = Array.from(new Set(programs.map((p) => p.tahun)))
      .filter((y) => Number.isFinite(y) && y > 0)
      .sort((a, b) => b - a);
    return [
      { value: "ALL", label: "Semua Tahun Pelatihan" },
      ...years.map((y) => ({
        value: String(y),
        label: `Tahun ${y}`,
      })),
    ];
  }, [programs]);

  const programsByYear = useMemo(() => {
    if (!selectedTahun || selectedTahun === "ALL") return programs;
    const yr = Number(selectedTahun);
    return programs.filter((p) => p.tahun === yr);
  }, [programs, selectedTahun]);

  const paketOptions = useMemo<ComboboxOptionItem[]>(() => {
    const seen = new Map<string, ComboboxOptionItem>();
    for (const prog of programsByYear) {
      if (!seen.has(prog.paketId)) {
        seen.set(prog.paketId, {
          value: prog.paketId,
          label: prog.namaPaket,
          badge: `Tahun ${prog.tahun}`,
        });
      }
    }
    return Array.from(seen.values());
  }, [programsByYear]);

  const programOptions = useMemo<ComboboxOptionItem[]>(() => {
    if (!selectedPaketId) return [];
    return programsByYear
      .filter((p) => p.paketId === selectedPaketId)
      .map((p) => ({
        value: p.id,
        label: p.namaProgramLengkap,
        badge:
          p.statusEvaluasi === "DIBUKA"
            ? "Evaluasi Dibuka"
            : p.statusEvaluasi === "BELUM_SELESAI"
              ? "Belum Dibuka"
              : "Ditutup",
        sublabel: `${p.namaLokasi} • Selesai ${formatDateId(p.tglSelesaiPelatihan)}`,
      }));
  }, [programsByYear, selectedPaketId]);

  const selectedProgram = useMemo(
    () => programs.find((p) => p.id === selectedProgramId) ?? null,
    [programs, selectedProgramId]
  );

  const evalPaketOptions = useMemo<ComboboxOptionItem[]>(
    () =>
      activePakets.map((pk) => {
        const totalQ =
          pk.sections.PENDAFTARAN.length +
          pk.sections.PROGRAM.length +
          pk.sections.INSTRUKTUR.length +
          pk.sections.PENYELENGGARAAN.length;
        return {
          value: pk.id,
          label: pk.nama,
          sublabel: pk.deskripsi
            ? `${pk.deskripsi} (${totalQ} pertanyaan)`
            : `${totalQ} pertanyaan evaluasi`,
        };
      }),
    [activePakets]
  );

  const selectedEvalPaket = useMemo(
    () => activePakets.find((p) => p.id === selectedEvaluasiPaketId) ?? null,
    [activePakets, selectedEvaluasiPaketId]
  );

  const hasAnyQuestions = useMemo(() => {
    if (!selectedEvalPaket) return false;
    return (
      selectedEvalPaket.sections.PENDAFTARAN.length +
        selectedEvalPaket.sections.PROGRAM.length +
        selectedEvalPaket.sections.INSTRUKTUR.length +
        selectedEvalPaket.sections.PENYELENGGARAAN.length >
      0
    );
  }, [selectedEvalPaket]);

  const canProceed =
    Boolean(selectedProgram?.isEvaluasiAktif) &&
    Boolean(selectedEvalPaket) &&
    hasAnyQuestions;

  return (
    <div className="space-y-5">
      {/* Papan Informasi (selaras dengan Survei & Daftar Ulang) */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
          <div className="space-y-2 text-sm leading-relaxed text-slate-800">
            <h2 className="text-base font-bold text-slate-900">
              Instrumen Evaluasi Penyelenggaraan Pelatihan Vokasi
            </h2>
            <p>
              Silakan pilih paket dan program pelatihan yang Anda ikuti.
              Formulir evaluasi dibuka mulai{" "}
              <strong>H-{durasiHariSebelumSelesai}</strong> hari sebelum hingga{" "}
              <strong>H+{durasiHariSetelahSelesai}</strong> hari setelah
              tanggal selesai program pelatihan.
            </p>
            <p className="text-xs text-slate-700 sm:text-sm">
              Respon Anda bersifat anonim dan digunakan untuk evaluasi serta
              peningkatan kualitas pelatihan di BPVP Banda Aceh.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba Lagi
          </button>
        </div>
      )}

      <div className="space-y-4">
        <SearchableCombobox
          id="tahun-pelatihan"
          label="Tahun Pelatihan"
          placeholder="Semua Tahun Pelatihan"
          options={tahunOptions}
          value={selectedTahun}
          searchable={false}
          loading={loading}
          onChange={(item) => onSelectTahun(item ? item.value : "ALL")}
        />

        <SearchableCombobox
          id="paket-pelatihan"
          label="Paket Pelatihan"
          placeholder="Cari atau pilih paket pelatihan..."
          options={paketOptions}
          value={selectedPaketId}
          loading={loading}
          required
          onChange={(item) => onSelectPaket(item ? item.value : "")}
          emptyText="Belum ada paket pelatihan tersinkronisasi."
        />

        <SearchableCombobox
          id="program-pelatihan"
          label="Program Pelatihan"
          placeholder={
            selectedPaketId
              ? "Cari atau pilih program pelatihan..."
              : "Pilih paket pelatihan terlebih dahulu"
          }
          options={programOptions}
          value={selectedProgramId}
          disabled={!selectedPaketId}
          loading={loading}
          required
          onChange={(item) => onSelectProgram(item ? item.value : "")}
          emptyText="Tidak ada program pada paket ini."
        />
      </div>

      {selectedProgram && (
        <div
          className={`rounded-xl border p-4 text-sm ${
            selectedProgram.isEvaluasiAktif
              ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
              : selectedProgram.statusEvaluasi === "BELUM_SELESAI"
                ? "border-amber-200 bg-amber-50/80 text-amber-950"
                : "border-red-200 bg-red-50/80 text-red-950"
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-semibold">
                {selectedProgram.isEvaluasiAktif ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>Evaluasi Sedang Dibuka</span>
                  </>
                ) : selectedProgram.statusEvaluasi === "BELUM_SELESAI" ? (
                  <>
                    <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>Evaluasi Belum Dibuka</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 shrink-0 text-red-600" />
                    <span>Masa Evaluasi Telah Ditutup</span>
                  </>
                )}
              </div>
              <p className="text-xs leading-relaxed opacity-90">
                {selectedProgram.isEvaluasiAktif
                  ? `Silakan lanjut mengisi evaluasi dalam rentang ${formatDateId(
                      selectedProgram.evaluasiMulai
                    )} s.d. ${formatDateId(selectedProgram.evaluasiAkhir)}.`
                  : selectedProgram.statusEvaluasi === "BELUM_SELESAI"
                    ? `Program pelatihan dijadwalkan selesai pada ${formatDateId(
                        selectedProgram.tglSelesaiPelatihan
                      )}. Evaluasi baru dibuka mulai ${formatDateId(
                        selectedProgram.evaluasiMulai
                      )} (H-${durasiHariSebelumSelesai}) s.d. ${formatDateId(
                        selectedProgram.evaluasiAkhir
                      )} (H+${durasiHariSetelahSelesai}).`
                    : `Masa pengisian evaluasi (${formatDateId(
                        selectedProgram.evaluasiMulai
                      )} s.d. ${formatDateId(
                        selectedProgram.evaluasiAkhir
                      )}) telah berakhir.`}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 border-t border-black/10 pt-3 text-xs sm:grid-cols-3">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 shrink-0 opacity-75" />
              <span>
                Pelatihan: {formatDateId(selectedProgram.tglMulaiPelatihan)} -{" "}
                {formatDateId(selectedProgram.tglSelesaiPelatihan)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 opacity-75" />
              <span>{selectedProgram.namaLokasi || "-"}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 shrink-0 opacity-75" />
              <span>{selectedProgram.instrukturs.length} Instruktur Terdaftar</span>
            </div>
          </div>
        </div>
      )}

      {selectedProgram?.isEvaluasiAktif && (
        <div className="space-y-3 border-t border-slate-200 pt-4">
          {activePakets.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Belum ada paket soal evaluasi yang diaktifkan oleh admin BPVP.
              Silakan hubungi panitia pelatihan.
            </div>
          ) : activePakets.length === 1 ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-700">
              <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <div>
                <p className="font-semibold text-slate-900">
                  Instrumen Aktif: {activePakets[0].nama}
                </p>
                {activePakets[0].deskripsi && (
                  <p className="mt-0.5 text-slate-600">
                    {activePakets[0].deskripsi}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <SearchableCombobox
              id="evaluasi-paket-soal"
              label="Pilih Instrumen / Paket Soal Evaluasi"
              placeholder="Pilih instrumen evaluasi yang akan diisi..."
              options={evalPaketOptions}
              value={selectedEvaluasiPaketId}
              searchable={false}
              required
              onChange={(item) =>
                onSelectEvaluasiPaket(item ? item.value : "")
              }
            />
          )}

          {selectedEvalPaket && !hasAnyQuestions && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Paket soal evaluasi ini belum memiliki pertanyaan yang disiapkan.
            </div>
          )}
        </div>
      )}

      <div className="flex justify-end pt-2">
        <button
          type="button"
          disabled={!canProceed}
          onClick={onNext}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          <span>Mulai Evaluasi</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
