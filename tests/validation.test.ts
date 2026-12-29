import assert from "node:assert/strict";
import test from "node:test";
import { computeEvaluasiWindow } from "../lib/public-auth";
import {
  rawEvaluasiSubmissionSchema,
  validateFullEvaluasiSubmission,
} from "../lib/validation";
import type { EvaluasiPaketSoalItem, EvaluasiProgramItem } from "../lib/types";

const SAMPLE_PAKET: EvaluasiPaketSoalItem = {
  id: "ev-pkt-1",
  nama: "Instrumen Evaluasi Standar",
  deskripsi: "",
  sections: {
    PENDAFTARAN: [
      {
        id: "q-reg-1",
        bagian: "PENDAFTARAN",
        urutan: 1,
        tipe: "MULTIPLE_CHOICE",
        pertanyaan: "Kejelasan informasi pendaftaran",
        panduanJawaban: "",
        isRequired: true,
        allowOther: true,
        useScoring: true,
        options: [
          { id: "o1", label: "Sangat Jelas", score: 4 },
          { id: "o2", label: "Cukup", score: 3 },
        ],
        scaleMinLabel: "",
        scaleMaxLabel: "",
      },
    ],
    PROGRAM: [
      {
        id: "q-prog-1",
        bagian: "PROGRAM",
        urutan: 1,
        tipe: "LINEAR_SCALE",
        pertanyaan: "Kesesuaian materi",
        panduanJawaban: "",
        isRequired: true,
        allowOther: false,
        useScoring: true,
        options: [
          { id: "s1", label: "1", score: 1 },
          { id: "s2", label: "2", score: 2 },
          { id: "s3", label: "3", score: 3 },
          { id: "s4", label: "4", score: 4 },
        ],
        scaleMinLabel: "Kurang",
        scaleMaxLabel: "Sangat Baik",
      },
    ],
    INSTRUKTUR: [
      {
        id: "q-inst-1",
        bagian: "INSTRUKTUR",
        urutan: 1,
        tipe: "LINEAR_SCALE",
        pertanyaan: "Penguasaan materi oleh instruktur",
        panduanJawaban: "",
        isRequired: true,
        allowOther: false,
        useScoring: true,
        options: [
          { id: "is1", label: "1", score: 1 },
          { id: "is4", label: "4", score: 4 },
        ],
        scaleMinLabel: "Kurang",
        scaleMaxLabel: "Sangat Baik",
      },
    ],
    PENYELENGGARAAN: [
      {
        id: "q-peny-1",
        bagian: "PENYELENGGARAAN",
        urutan: 1,
        tipe: "CHECKBOX",
        pertanyaan: "Fasilitas yang perlu ditingkatkan",
        panduanJawaban: "",
        isRequired: true,
        allowOther: true,
        useScoring: false,
        options: [
          { id: "c1", label: "Ruang Kelas", score: 0 },
          { id: "c2", label: "Alat Praktik", score: 0 },
        ],
        scaleMinLabel: "",
        scaleMaxLabel: "",
      },
    ],
  },
};

const SAMPLE_PROGRAM: EvaluasiProgramItem = {
  id: "prog-link-1",
  paketId: "paket-1",
  tahun: 2026,
  batch: 1,
  batchRomawi: "I",
  namaPaket: "Paket I - 2026",
  jenisPelatihanNama: "APBN",
  namaProgramLengkap: "Practical Office Advance",
  namaLokasi: "BPVP Banda Aceh",
  tglMulaiPelatihan: "2026-04-01",
  tglSelesaiPelatihan: "2026-04-20",
  evaluasiMulai: "2026-04-21",
  evaluasiAkhir: "2026-04-25",
  statusEvaluasi: "DIBUKA",
  isEvaluasiAktif: true,
  instrukturs: [
    { id: "inst-1", nama: "Instruktur A", peran: "UTAMA", source: "SIMPEG" },
    { id: "inst-2", nama: "Instruktur B", peran: "PENGGANTI", source: "SIMPEG" },
  ],
};

test("computeEvaluasiWindow opens H-before through H+after around tglSelesaiPelatihan", () => {
  const before = computeEvaluasiWindow("2026-04-20", 5, "2026-04-14", 5);
  assert.equal(before.statusEvaluasi, "BELUM_SELESAI");
  assert.equal(before.isEvaluasiAktif, false);
  assert.equal(before.evaluasiMulai, "2026-04-15");
  assert.equal(before.evaluasiAkhir, "2026-04-25");

  const startDay = computeEvaluasiWindow("2026-04-20", 5, "2026-04-15", 5);
  assert.equal(startDay.statusEvaluasi, "DIBUKA");
  assert.equal(startDay.isEvaluasiAktif, true);

  const finishDay = computeEvaluasiWindow("2026-04-20", 5, "2026-04-20", 5);
  assert.equal(finishDay.statusEvaluasi, "DIBUKA");
  assert.equal(finishDay.isEvaluasiAktif, true);

  const endDay = computeEvaluasiWindow("2026-04-20", 5, "2026-04-25", 5);
  assert.equal(endDay.statusEvaluasi, "DIBUKA");
  assert.equal(endDay.isEvaluasiAktif, true);

  const after = computeEvaluasiWindow("2026-04-20", 5, "2026-04-26", 5);
  assert.equal(after.statusEvaluasi, "DITUTUP");
  assert.equal(after.isEvaluasiAktif, false);
});

test("validateFullEvaluasiSubmission skips answers for non-teaching instructor and scores teaching instructor", () => {
  const parsed = rawEvaluasiSubmissionSchema.parse({
    evaluasiPaketId: "ev-pkt-1",
    paketId: "paket-1",
    paketPelatihanProgramId: "prog-link-1",
    pendaftaran: [{ questionId: "q-reg-1", selectedOptionIds: ["o1"] }],
    program: [{ questionId: "q-prog-1", selectedOptionIds: ["s4"] }],
    instruktur: [
      {
        instrukturId: "inst-1",
        mengajar: true,
        answers: [{ questionId: "q-inst-1", selectedOptionIds: ["is4"] }],
      },
      {
        instrukturId: "inst-2",
        mengajar: false,
        answers: [{ questionId: "q-inst-1", selectedOptionIds: ["is1"] }],
      },
    ],
    penyelenggaraan: [
      {
        questionId: "q-peny-1",
        selectedOptionIds: ["c1", "__OTHER__"],
        otherText: "Koneksi WiFi",
      },
    ],
  });

  const res = validateFullEvaluasiSubmission({
    paketSoal: SAMPLE_PAKET,
    program: SAMPLE_PROGRAM,
    submission: parsed,
  });

  assert.equal(res.valid, true);
  assert.equal(res.skorTotal, 12); // 4 (pendaftaran) + 4 (program) + 4 (inst-1)
  assert.equal(res.instruktur[0]?.mengajar, true);
  assert.equal(res.instruktur[0]?.skorInstruktur, 4);
  assert.equal(res.instruktur[1]?.mengajar, false);
  assert.equal(res.instruktur[1]?.answers.length, 0);
  assert.equal(
    res.penyelenggaraan[0]?.jawaban,
    "Ruang Kelas, Lainnya: Koneksi WiFi"
  );
});

test("validateFullEvaluasiSubmission requires __OTHER__ text when selected", () => {
  const parsed = rawEvaluasiSubmissionSchema.parse({
    evaluasiPaketId: "ev-pkt-1",
    paketId: "paket-1",
    paketPelatihanProgramId: "prog-link-1",
    pendaftaran: [{ questionId: "q-reg-1", selectedOptionIds: ["__OTHER__"], otherText: "   " }],
    program: [{ questionId: "q-prog-1", selectedOptionIds: ["s3"] }],
    instruktur: [
      { instrukturId: "inst-1", mengajar: false, answers: [] },
      { instrukturId: "inst-2", mengajar: false, answers: [] },
    ],
    penyelenggaraan: [{ questionId: "q-peny-1", selectedOptionIds: ["c2"] }],
  });

  const res = validateFullEvaluasiSubmission({
    paketSoal: SAMPLE_PAKET,
    program: SAMPLE_PROGRAM,
    submission: parsed,
  });

  assert.equal(res.valid, false);
  assert.ok(res.firstError?.includes("lainnya"));
});
