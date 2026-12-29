import { z } from "zod";
import {
  EVALUASI_SECTION_KEYS,
  EVALUASI_SECTION_LABELS,
  type EvaluasiAnswerEntry,
  type EvaluasiInstrukturResponseEntry,
  type EvaluasiPaketSoalItem,
  type EvaluasiProgramItem,
  type EvaluasiQuestionItem,
  type EvaluasiSectionKey,
} from "./types";

export const rawAnswerInputSchema = z.object({
  questionId: z.string().trim().min(1),
  selectedOptionIds: z.array(z.string()).optional().default([]),
  textValue: z.string().optional().default(""),
  otherText: z.string().optional().default(""),
});

export type RawAnswerInput = z.infer<typeof rawAnswerInputSchema>;

export const rawEvaluasiSubmissionSchema = z.object({
  evaluasiPaketId: z.string().trim().min(1, "Paket soal evaluasi wajib dipilih."),
  paketId: z.string().trim().min(1, "Paket pelatihan wajib dipilih."),
  paketPelatihanProgramId: z
    .string()
    .trim()
    .min(1, "Program pelatihan wajib dipilih."),
  pendaftaran: z.array(rawAnswerInputSchema).default([]),
  program: z.array(rawAnswerInputSchema).default([]),
  instruktur: z
    .array(
      z.object({
        instrukturId: z.string().trim().min(1),
        mengajar: z.boolean().nullable(),
        answers: z.array(rawAnswerInputSchema).default([]),
      })
    )
    .default([]),
  penyelenggaraan: z.array(rawAnswerInputSchema).default([]),
});

export type RawEvaluasiSubmission = z.infer<typeof rawEvaluasiSubmissionSchema>;

export function validateQuestionSectionAnswers(
  questions: EvaluasiQuestionItem[],
  rawAnswers: RawAnswerInput[],
  sectionLabel: string
): {
  entries: EvaluasiAnswerEntry[];
  errors: Record<string, string>;
  sectionScore: number | null;
} {
  const answerMap = new Map(rawAnswers.map((a) => [a.questionId, a]));
  const entries: EvaluasiAnswerEntry[] = [];
  const errors: Record<string, string> = {};
  let hasScoredQuestion = false;
  let scoreSum = 0;

  for (const q of questions) {
    const raw = answerMap.get(q.id) ?? {
      questionId: q.id,
      selectedOptionIds: [],
      textValue: "",
      otherText: "",
    };

    const optMap = new Map(q.options.map((o) => [o.id, o]));
    let jawaban = "";
    let selectedOptionIds: string[] = [];
    let selectedLabels: string[] = [];
    let otherText = "";
    let qScore: number | null = null;

    if (q.tipe === "SHORT_ANSWER" || q.tipe === "PARAGRAPH") {
      jawaban = raw.textValue.trim();
      if (q.isRequired && !jawaban) {
        errors[q.id] = `Pertanyaan pada ${sectionLabel} wajib diisi.`;
      }
    } else if (q.tipe === "MULTIPLE_CHOICE") {
      const pickedId = raw.selectedOptionIds[0] || "";
      const isOther = pickedId === "__OTHER__" && q.allowOther;
      if (isOther) {
        selectedOptionIds = ["__OTHER__"];
        otherText = raw.otherText.trim();
        selectedLabels = ["Lainnya"];
        jawaban = otherText ? `Lainnya: ${otherText}` : "";
        if (!otherText) {
          errors[q.id] = "Isian lainnya wajib dilengkapi.";
        }
      } else if (pickedId && optMap.has(pickedId)) {
        const opt = optMap.get(pickedId)!;
        selectedOptionIds = [opt.id];
        selectedLabels = [opt.label || opt.id];
        jawaban = opt.label || opt.id;
        if (q.useScoring) {
          qScore = opt.score;
          hasScoredQuestion = true;
          scoreSum += opt.score;
        }
      } else if (q.isRequired) {
        errors[q.id] = `Pertanyaan pada ${sectionLabel} wajib dipilih.`;
      }
    } else if (q.tipe === "CHECKBOX") {
      const picked = raw.selectedOptionIds.filter(
        (id) => (id === "__OTHER__" && q.allowOther) || optMap.has(id)
      );
      selectedOptionIds = picked;
      const labels: string[] = [];
      let sumOptScore = 0;

      for (const id of picked) {
        if (id === "__OTHER__") {
          otherText = raw.otherText.trim();
          if (!otherText) {
            errors[q.id] = "Isian lainnya wajib dilengkapi.";
          } else {
            labels.push(`Lainnya: ${otherText}`);
          }
        } else {
          const opt = optMap.get(id)!;
          labels.push(opt.label || opt.id);
          if (q.useScoring) {
            sumOptScore += opt.score;
          }
        }
      }

      selectedLabels = labels;
      jawaban = labels.join(", ");
      if (q.isRequired && picked.length === 0) {
        errors[q.id] = `Pilih minimal satu jawaban pada ${sectionLabel}.`;
      } else if (q.useScoring && picked.length > 0) {
        qScore = sumOptScore;
        hasScoredQuestion = true;
        scoreSum += sumOptScore;
      }
    } else if (q.tipe === "LINEAR_SCALE") {
      const pickedId = raw.selectedOptionIds[0] || "";
      const optIdx = q.options.findIndex((o) => o.id === pickedId);
      if (optIdx !== -1) {
        const opt = q.options[optIdx];
        selectedOptionIds = [opt.id];
        const displayLabel = opt.label.trim() || String(optIdx + 1);
        selectedLabels = [displayLabel];
        jawaban = displayLabel;
        if (q.useScoring) {
          qScore = opt.score;
          hasScoredQuestion = true;
          scoreSum += opt.score;
        }
      } else if (q.isRequired) {
        errors[q.id] = `Skala penilaian pada ${sectionLabel} wajib dipilih.`;
      }
    }

    entries.push({
      questionId: q.id,
      urutan: q.urutan,
      tipe: q.tipe,
      pertanyaan: q.pertanyaan,
      jawaban,
      selectedOptionIds,
      selectedLabels,
      otherText,
      score: qScore,
    });
  }

  return {
    entries,
    errors,
    sectionScore: hasScoredQuestion ? scoreSum : null,
  };
}

export function validateFullEvaluasiSubmission(params: {
  paketSoal: EvaluasiPaketSoalItem;
  program: EvaluasiProgramItem;
  submission: RawEvaluasiSubmission;
}): {
  valid: boolean;
  firstError: string | null;
  pendaftaran: EvaluasiAnswerEntry[];
  programAnswers: EvaluasiAnswerEntry[];
  instruktur: EvaluasiInstrukturResponseEntry[];
  penyelenggaraan: EvaluasiAnswerEntry[];
  skorTotal: number | null;
} {
  const { paketSoal, program, submission } = params;

  const sectionInputs: Record<
    Exclude<EvaluasiSectionKey, "INSTRUKTUR">,
    RawAnswerInput[]
  > = {
    PENDAFTARAN: submission.pendaftaran,
    PROGRAM: submission.program,
    PENYELENGGARAAN: submission.penyelenggaraan,
  };

  let totalScore = 0;
  let anyScore = false;

  const pendaftaranRes = validateQuestionSectionAnswers(
    paketSoal.sections.PENDAFTARAN,
    sectionInputs.PENDAFTARAN,
    EVALUASI_SECTION_LABELS.PENDAFTARAN
  );
  const pErr = Object.values(pendaftaranRes.errors)[0];
  if (pErr) {
    return {
      valid: false,
      firstError: pErr,
      pendaftaran: [],
      programAnswers: [],
      instruktur: [],
      penyelenggaraan: [],
      skorTotal: null,
    };
  }
  if (pendaftaranRes.sectionScore !== null) {
    anyScore = true;
    totalScore += pendaftaranRes.sectionScore;
  }

  const programRes = validateQuestionSectionAnswers(
    paketSoal.sections.PROGRAM,
    sectionInputs.PROGRAM,
    EVALUASI_SECTION_LABELS.PROGRAM
  );
  const progErr = Object.values(programRes.errors)[0];
  if (progErr) {
    return {
      valid: false,
      firstError: progErr,
      pendaftaran: [],
      programAnswers: [],
      instruktur: [],
      penyelenggaraan: [],
      skorTotal: null,
    };
  }
  if (programRes.sectionScore !== null) {
    anyScore = true;
    totalScore += programRes.sectionScore;
  }

  const instrukturInputMap = new Map(
    submission.instruktur.map((i) => [i.instrukturId, i])
  );
  const instrukturResults: EvaluasiInstrukturResponseEntry[] = [];

  if (paketSoal.sections.INSTRUKTUR.length > 0 && program.instrukturs.length > 0) {
    for (const inst of program.instrukturs) {
      const inp = instrukturInputMap.get(inst.id);
      if (!inp || typeof inp.mengajar !== "boolean") {
        return {
          valid: false,
          firstError: `Konfirmasi kehadiran mengajar untuk instruktur "${inst.nama}" wajib dipilih.`,
          pendaftaran: [],
          programAnswers: [],
          instruktur: [],
          penyelenggaraan: [],
          skorTotal: null,
        };
      }

      if (!inp.mengajar) {
        instrukturResults.push({
          instrukturId: inst.id,
          instrukturNama: inst.nama,
          peran: inst.peran,
          mengajar: false,
          answers: [],
          skorInstruktur: null,
        });
        continue;
      }

      const instRes = validateQuestionSectionAnswers(
        paketSoal.sections.INSTRUKTUR,
        inp.answers,
        `Evaluasi Instruktur (${inst.nama})`
      );
      const instErr = Object.values(instRes.errors)[0];
      if (instErr) {
        return {
          valid: false,
          firstError: instErr,
          pendaftaran: [],
          programAnswers: [],
          instruktur: [],
          penyelenggaraan: [],
          skorTotal: null,
        };
      }
      if (instRes.sectionScore !== null) {
        anyScore = true;
        totalScore += instRes.sectionScore;
      }

      instrukturResults.push({
        instrukturId: inst.id,
        instrukturNama: inst.nama,
        peran: inst.peran,
        mengajar: true,
        answers: instRes.entries,
        skorInstruktur: instRes.sectionScore,
      });
    }
  }

  const penyRes = validateQuestionSectionAnswers(
    paketSoal.sections.PENYELENGGARAAN,
    sectionInputs.PENYELENGGARAAN,
    EVALUASI_SECTION_LABELS.PENYELENGGARAAN
  );
  const penyErr = Object.values(penyRes.errors)[0];
  if (penyErr) {
    return {
      valid: false,
      firstError: penyErr,
      pendaftaran: [],
      programAnswers: [],
      instruktur: [],
      penyelenggaraan: [],
      skorTotal: null,
    };
  }
  if (penyRes.sectionScore !== null) {
    anyScore = true;
    totalScore += penyRes.sectionScore;
  }

  void EVALUASI_SECTION_KEYS;

  return {
    valid: true,
    firstError: null,
    pendaftaran: pendaftaranRes.entries,
    programAnswers: programRes.entries,
    instruktur: instrukturResults,
    penyelenggaraan: penyRes.entries,
    skorTotal: anyScore ? totalScore : null,
  };
}
