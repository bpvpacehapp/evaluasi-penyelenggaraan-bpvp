"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Send,
  UserCheck,
  UserX,
} from "lucide-react";
import { SectionQuestionsStep } from "./SectionQuestionsStep";
import type { RawAnswerInput } from "@/lib/validation";
import type { EvaluasiInstrukturItem, EvaluasiQuestionItem } from "@/lib/types";

export interface InstructorDraftAnswer {
  instrukturId: string;
  mengajar: boolean | null;
  answers: RawAnswerInput[];
}

interface InstructorSectionStepProps {
  instrukturs: EvaluasiInstrukturItem[];
  questions: EvaluasiQuestionItem[];
  drafts: InstructorDraftAnswer[];
  onChangeDrafts: (next: InstructorDraftAnswer[]) => void;
  onBackToPreviousSection: () => void;
  onCompleteAllInstructors: () => void;
  isLastMainStep: boolean;
  submitting: boolean;
  submitError: string | null;
}

export function InstructorSectionStep({
  instrukturs,
  questions,
  drafts,
  onChangeDrafts,
  onBackToPreviousSection,
  onCompleteAllInstructors,
  isLastMainStep,
  submitting,
  submitError,
}: InstructorSectionStepProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [teachingError, setTeachingError] = useState<string | null>(null);

  useEffect(() => {
    if (activeIdx >= instrukturs.length && instrukturs.length > 0) {
      setActiveIdx(instrukturs.length - 1);
    }
  }, [activeIdx, instrukturs.length]);

  const currentInstructor = instrukturs[activeIdx];
  if (!currentInstructor) return null;

  const currentDraft: InstructorDraftAnswer = drafts.find(
    (d) => d.instrukturId === currentInstructor.id
  ) ?? {
    instrukturId: currentInstructor.id,
    mengajar: null,
    answers: [],
  };

  const updateCurrentDraft = (patch: Partial<InstructorDraftAnswer>) => {
    const nextItem: InstructorDraftAnswer = { ...currentDraft, ...patch };
    const exists = drafts.some(
      (d) => d.instrukturId === currentInstructor.id
    );
    const nextList = exists
      ? drafts.map((d) =>
          d.instrukturId === currentInstructor.id ? nextItem : d
        )
      : [...drafts, nextItem];
    onChangeDrafts(nextList);
  };

  const isLastInstructor = activeIdx === instrukturs.length - 1;
  const isFinalStepAndSubmit = isLastInstructor && isLastMainStep;

  const handleBack = () => {
    setTeachingError(null);
    if (activeIdx > 0) {
      setActiveIdx((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      onBackToPreviousSection();
    }
  };

  const advanceToNext = () => {
    setTeachingError(null);
    if (!isLastInstructor) {
      setActiveIdx((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      onCompleteAllInstructors();
    }
  };

  const peranLabel =
    currentInstructor.peran === "UTAMA"
      ? "Instruktur Utama"
      : currentInstructor.peran === "PENGGANTI"
        ? "Instruktur Pengganti"
        : currentInstructor.peran;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-blue-700 px-3 py-0.5 text-xs font-semibold text-white">
            Instruktur {activeIdx + 1} dari {instrukturs.length}
          </span>
          <span className="rounded-md bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
            {peranLabel}
          </span>
        </div>
        <h3 className="mt-2.5 text-base font-semibold text-slate-900 sm:text-lg">
          {currentInstructor.nama}
        </h3>
        <p className="mt-1 text-xs text-slate-700 sm:text-sm">
          Mohon konfirmasi terlebih dahulu apakah instruktur di atas mengajar di
          kelas Anda.
        </p>

        <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setTeachingError(null);
              updateCurrentDraft({ mengajar: true });
            }}
            className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition ${
              currentDraft.mengajar === true
                ? "border-blue-600 bg-white text-blue-900 ring-2 ring-blue-100"
                : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
            }`}
          >
            <UserCheck
              className={`h-5 w-5 shrink-0 ${
                currentDraft.mengajar === true
                  ? "text-blue-600"
                  : "text-slate-400"
              }`}
            />
            <div>
              <div className="font-medium">Ya, Mengajar</div>
              <div className="text-xs font-normal text-slate-500">
                Isi evaluasi untuk instruktur ini
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setTeachingError(null);
              updateCurrentDraft({ mengajar: false, answers: [] });
            }}
            className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition ${
              currentDraft.mengajar === false
                ? "border-amber-600 bg-white text-amber-950 ring-2 ring-amber-100"
                : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
            }`}
          >
            <UserX
              className={`h-5 w-5 shrink-0 ${
                currentDraft.mengajar === false
                  ? "text-amber-600"
                  : "text-slate-400"
              }`}
            />
            <div>
              <div className="font-medium">Tidak Mengajar</div>
              <div className="text-xs font-normal text-slate-500">
                Lewati evaluasi instruktur ini
              </div>
            </div>
          </button>
        </div>

        {teachingError && (
          <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{teachingError}</span>
          </p>
        )}
      </div>

      {currentDraft.mengajar === true ? (
        <SectionQuestionsStep
          key={currentInstructor.id}
          title={`Evaluasi Instruktur: ${currentInstructor.nama}`}
          subtitle="Berikan penilaian yang objektif terhadap pengajaran instruktur bersangkutan."
          questions={questions}
          answers={currentDraft.answers}
          onChangeAnswers={(nextAnswers) =>
            updateCurrentDraft({ answers: nextAnswers })
          }
          onBack={handleBack}
          onNext={advanceToNext}
          backLabel={
            activeIdx > 0 ? "Instruktur Sebelumnya" : "Kembali ke Bagian Sebelumnya"
          }
          nextLabel={
            isFinalStepAndSubmit
              ? "Kirim Evaluasi"
              : isLastInstructor
                ? "Lanjut ke Penyelenggaraan"
                : "Lanjut ke Instruktur Berikutnya"
          }
          isFinalSubmit={isFinalStepAndSubmit}
          submitting={submitting}
          submitError={submitError}
        />
      ) : (
        <div className="space-y-4">
          {currentDraft.mengajar === false && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Karena <strong>{currentInstructor.nama}</strong> tidak mengajar di
              kelas Anda, pertanyaan evaluasi untuk instruktur ini akan
              dilewati.
            </div>
          )}

          {submitError && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={handleBack}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>
                {activeIdx > 0
                  ? "Instruktur Sebelumnya"
                  : "Kembali ke Bagian Sebelumnya"}
              </span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                if (currentDraft.mengajar === null) {
                  setTeachingError(
                    `Pilih terlebih dahulu apakah "${currentInstructor.nama}" mengajar di kelas Anda.`
                  );
                  return;
                }
                advanceToNext();
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-xs transition disabled:opacity-60 ${
                isFinalStepAndSubmit
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-blue-700 hover:bg-blue-800"
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Mengirim Evaluasi...</span>
                </>
              ) : isFinalStepAndSubmit ? (
                <>
                  <Send className="h-4 w-4" />
                  <span>Kirim Evaluasi</span>
                </>
              ) : (
                <>
                  <span>
                    {isLastInstructor
                      ? "Lanjut ke Penyelenggaraan"
                      : "Lanjut ke Instruktur Berikutnya"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
