export type EvaluasiSectionKey =
  | "PENDAFTARAN"
  | "PROGRAM"
  | "INSTRUKTUR"
  | "PENYELENGGARAAN";

export const EVALUASI_SECTION_KEYS: EvaluasiSectionKey[] = [
  "PENDAFTARAN",
  "PROGRAM",
  "INSTRUKTUR",
  "PENYELENGGARAAN",
];

export const EVALUASI_SECTION_LABELS: Record<EvaluasiSectionKey, string> = {
  PENDAFTARAN: "Pendaftaran Pelatihan",
  PROGRAM: "Program Pelatihan",
  INSTRUKTUR: "Evaluasi Instruktur",
  PENYELENGGARAAN: "Penyelenggaraan Pelatihan",
};

export type EvaluasiQuestionType =
  | "SHORT_ANSWER"
  | "PARAGRAPH"
  | "MULTIPLE_CHOICE"
  | "CHECKBOX"
  | "LINEAR_SCALE";

export interface EvaluasiOptionItem {
  id: string;
  label: string;
  score: number;
}

export interface EvaluasiQuestionItem {
  id: string;
  bagian: EvaluasiSectionKey;
  urutan: number;
  tipe: EvaluasiQuestionType;
  pertanyaan: string;
  panduanJawaban: string;
  isRequired: boolean;
  allowOther: boolean;
  useScoring: boolean;
  options: EvaluasiOptionItem[];
  scaleMinLabel: string;
  scaleMaxLabel: string;
}

export interface EvaluasiPaketSoalItem {
  id: string;
  nama: string;
  deskripsi: string;
  sections: Record<EvaluasiSectionKey, EvaluasiQuestionItem[]>;
}

export interface EvaluasiInstrukturItem {
  id: string; // ID unik instruktur pada link program
  nama: string;
  peran: "UTAMA" | "PENGGANTI" | string;
  source: "SIMPEG" | "OUTSOURCING" | string;
}

export interface EvaluasiProgramItem {
  id: string; // paketPelatihanProgramId
  paketId: string;
  tahun: number;
  batch: number;
  batchRomawi: string;
  namaPaket: string;
  jenisPelatihanNama: string;
  namaProgramLengkap: string;
  namaLokasi: string;
  tglMulaiPelatihan: string;
  tglSelesaiPelatihan: string;
  evaluasiMulai: string | null;
  evaluasiAkhir: string | null;
  statusEvaluasi: "BELUM_SELESAI" | "DIBUKA" | "DITUTUP";
  isEvaluasiAktif: boolean;
  instrukturs: EvaluasiInstrukturItem[];
}

export interface EvaluasiConfigPayload {
  isFormAktif: boolean;
  durasiHariSebelumSelesai: number;
  durasiHariSetelahSelesai: number;
  activePakets: EvaluasiPaketSoalItem[];
  programs: EvaluasiProgramItem[];
  syncedAt: string;
}

export interface EvaluasiAnswerEntry {
  questionId: string;
  urutan: number;
  tipe: EvaluasiQuestionType;
  pertanyaan: string;
  jawaban: string;
  selectedOptionIds: string[];
  selectedLabels: string[];
  otherText: string;
  score: number | null;
}

export interface EvaluasiInstrukturResponseEntry {
  instrukturId: string;
  instrukturNama: string;
  peran: string;
  mengajar: boolean;
  answers: EvaluasiAnswerEntry[];
  skorInstruktur: number | null;
}

export interface EvaluasiSubmissionSuccess {
  evaluasiPaketNama: string;
  namaPaket: string;
  namaProgramLengkap: string;
  namaLokasi: string;
  createdAtWib: string;
}
