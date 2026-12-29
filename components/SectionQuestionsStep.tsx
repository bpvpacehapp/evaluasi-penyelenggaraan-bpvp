"use client";

import { useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Loader2, Send } from "lucide-react";
import { validateQuestionSectionAnswers, type RawAnswerInput } from "@/lib/validation";
import type { EvaluasiQuestionItem } from "@/lib/types";

interface SectionQuestionsStepProps {
  title: string;
  subtitle?: string;
  questions: EvaluasiQuestionItem[];
  answers: RawAnswerInput[];
  onChangeAnswers: (next: RawAnswerInput[]) => void;
  onBack: () => void;
  onNext: () => void;
  backLabel?: string;
  nextLabel?: string;
  isFinalSubmit?: boolean;
  submitting?: boolean;
  submitError?: string | null;
}

export function SectionQuestionsStep({
  title,
  subtitle,
  questions,
  answers,
  onChangeAnswers,
  onBack,
  onNext,
  backLabel = "Kembali",
  nextLabel = "Lanjut",
  isFinalSubmit = false,
  submitting = false,
  submitError = null,
}: SectionQuestionsStepProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const getAnswerFor = (questionId: string): RawAnswerInput => {
    return (
      answers.find((a) => a.questionId === questionId) ?? {
        questionId,
        selectedOptionIds: [],
        textValue: "",
        otherText: "",
      }
    );
  };

  const upsertAnswer = (updated: RawAnswerInput) => {
    const exists = answers.some((a) => a.questionId === updated.questionId);
    const next = exists
      ? answers.map((a) => (a.questionId === updated.questionId ? updated : a))
      : [...answers, updated];
    onChangeAnswers(next);
    if (errors[updated.questionId]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[updated.questionId];
        return copy;
      });
    }
  };

  const handleContinue = () => {
    const result = validateQuestionSectionAnswers(questions, answers, title);
    const errorEntries = Object.entries(result.errors);
    if (errorEntries.length > 0) {
      setErrors(result.errors);
      const firstId = errorEntries[0][0];
      const el = document.getElementById(`q-card-${firstId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }
    setErrors({});
    onNext();
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-base font-semibold text-slate-900">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
            {subtitle}
          </p>
        )}
      </div>

      {questions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          Tidak ada pertanyaan pada bagian ini.
        </div>
      ) : (
        <div className="space-y-5">
          {questions.map((q, idx) => {
            const val = getAnswerFor(q.id);
            const err = errors[q.id];

            return (
              <div
                key={q.id}
                id={`q-card-${q.id}`}
                className={`rounded-2xl border p-4 transition sm:p-5 ${
                  err
                    ? "border-red-400 bg-white"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm leading-relaxed font-medium whitespace-pre-line text-slate-800">
                      <span className="mr-1 text-slate-700">{idx + 1}.</span>
                      {q.pertanyaan}
                      {q.isRequired && (
                        <span className="ml-1 text-red-600">*</span>
                      )}
                    </div>
                    {q.panduanJawaban && (
                      <p className="mt-1 text-xs whitespace-pre-line text-slate-600">
                        {q.panduanJawaban}
                      </p>
                    )}
                  </div>
                </div>

                {q.tipe === "SHORT_ANSWER" && (
                  <input
                    type="text"
                    value={val.textValue}
                    onChange={(e) =>
                      upsertAnswer({ ...val, textValue: e.target.value })
                    }
                    placeholder="Tulis jawaban singkat Anda..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                )}

                {q.tipe === "PARAGRAPH" && (
                  <textarea
                    rows={4}
                    value={val.textValue}
                    onChange={(e) =>
                      upsertAnswer({ ...val, textValue: e.target.value })
                    }
                    placeholder="Tulis uraian atau masukan Anda..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                )}

                {q.tipe === "MULTIPLE_CHOICE" && (
                  <div className="space-y-2">
                    {q.options.map((opt) => {
                      const checked = val.selectedOptionIds[0] === opt.id;
                      return (
                        <label
                          key={opt.id}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-normal transition ${
                            checked
                              ? "border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-100"
                              : err
                                ? "border-red-400 bg-white text-slate-800 hover:bg-slate-50"
                                : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`mc-${q.id}`}
                            checked={checked}
                            onChange={() =>
                              upsertAnswer({
                                ...val,
                                selectedOptionIds: [opt.id],
                                otherText: "",
                              })
                            }
                            className="h-4 w-4 shrink-0 border-slate-300 text-blue-700 focus:ring-blue-600"
                          />
                          <span className="leading-snug">{opt.label}</span>
                        </label>
                      );
                    })}

                    {q.allowOther && (
                      <div
                        className={`rounded-xl border px-3.5 py-3 transition ${
                          val.selectedOptionIds[0] === "__OTHER__"
                            ? "border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-100"
                            : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                        }`}
                      >
                        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-normal text-slate-800">
                          <input
                            type="radio"
                            name={`mc-${q.id}`}
                            checked={val.selectedOptionIds[0] === "__OTHER__"}
                            onChange={() =>
                              upsertAnswer({
                                ...val,
                                selectedOptionIds: ["__OTHER__"],
                              })
                            }
                            className="h-4 w-4 shrink-0 border-slate-300 text-blue-700 focus:ring-blue-600"
                          />
                          <span>Lainnya (sebutkan):</span>
                        </label>
                        {val.selectedOptionIds[0] === "__OTHER__" && (
                          <input
                            type="text"
                            value={val.otherText}
                            onChange={(e) =>
                              upsertAnswer({
                                ...val,
                                selectedOptionIds: ["__OTHER__"],
                                otherText: e.target.value,
                              })
                            }
                            placeholder="Tuliskan jawaban lainnya..."
                            className="mt-2.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}

                {q.tipe === "CHECKBOX" && (
                  <div className="space-y-2">
                    {q.options.map((opt) => {
                      const checked = val.selectedOptionIds.includes(opt.id);
                      return (
                        <label
                          key={opt.id}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-normal transition ${
                            checked
                              ? "border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-100"
                              : err
                                ? "border-red-400 bg-white text-slate-800 hover:bg-slate-50"
                                : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const nextIds = checked
                                ? val.selectedOptionIds.filter(
                                    (id) => id !== opt.id
                                  )
                                : [...val.selectedOptionIds, opt.id];
                              upsertAnswer({
                                ...val,
                                selectedOptionIds: nextIds,
                              });
                            }}
                            className="h-4 w-4 shrink-0 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                          />
                          <span className="leading-snug">{opt.label}</span>
                        </label>
                      );
                    })}

                    {q.allowOther && (
                      <div
                        className={`rounded-xl border px-3.5 py-3 transition ${
                          val.selectedOptionIds.includes("__OTHER__")
                            ? "border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-100"
                            : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                        }`}
                      >
                        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-normal text-slate-800">
                          <input
                            type="checkbox"
                            checked={val.selectedOptionIds.includes("__OTHER__")}
                            onChange={() => {
                              const hasOther =
                                val.selectedOptionIds.includes("__OTHER__");
                              const nextIds = hasOther
                                ? val.selectedOptionIds.filter(
                                    (id) => id !== "__OTHER__"
                                  )
                                : [...val.selectedOptionIds, "__OTHER__"];
                              upsertAnswer({
                                ...val,
                                selectedOptionIds: nextIds,
                                otherText: hasOther ? "" : val.otherText,
                              });
                            }}
                            className="h-4 w-4 shrink-0 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                          />
                          <span>Lainnya (sebutkan):</span>
                        </label>
                        {val.selectedOptionIds.includes("__OTHER__") && (
                          <input
                            type="text"
                            value={val.otherText}
                            onChange={(e) =>
                              upsertAnswer({
                                ...val,
                                otherText: e.target.value,
                              })
                            }
                            placeholder="Tuliskan jawaban lainnya..."
                            className="mt-2.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}

                {q.tipe === "LINEAR_SCALE" && (
                  <div
                    className={`rounded-xl border px-2 py-3.5 sm:px-4 sm:py-4 ${
                      err
                        ? "border-red-400 bg-white"
                        : "border-slate-200 bg-slate-50/50"
                    }`}
                  >
                    {(q.scaleMinLabel || q.scaleMaxLabel) && (
                      <div className="mb-3 flex items-center justify-between gap-4 text-[11px] font-medium text-slate-700 sm:text-xs">
                        <span>{q.scaleMinLabel}</span>
                        <span className="text-right">{q.scaleMaxLabel}</span>
                      </div>
                    )}
                    <div
                      role="radiogroup"
                      aria-label={q.pertanyaan}
                      className="grid gap-0.5 sm:gap-2"
                      style={{
                        gridTemplateColumns: `repeat(${Math.max(
                          q.options.length,
                          1
                        )}, minmax(0, 1fr))`,
                      }}
                    >
                      {q.options.map((opt, optIdx) => {
                        const checked = val.selectedOptionIds[0] === opt.id;
                        const optLabel = opt.label.trim() || String(optIdx + 1);
                        return (
                          <label
                            key={opt.id}
                            className="group flex cursor-pointer select-none flex-col items-center gap-1.5 py-0.5"
                          >
                            <span
                              className={`text-xs font-normal ${
                                checked ? "text-blue-700" : "text-slate-800"
                              }`}
                            >
                              {optLabel}
                            </span>
                            <span
                              className={`relative flex h-6 w-6 items-center justify-center rounded-full border-2 transition-all sm:h-7 sm:w-7 ${
                                checked
                                  ? "border-blue-600 bg-blue-600 shadow-xs ring-2 ring-blue-100"
                                  : "border-slate-400 bg-white group-hover:border-blue-500 group-hover:bg-blue-50/50"
                              }`}
                            >
                              <input
                                type="radio"
                                name={`scale-${q.id}`}
                                value={opt.id}
                                checked={checked}
                                onChange={() =>
                                  upsertAnswer({
                                    ...val,
                                    selectedOptionIds: [opt.id],
                                  })
                                }
                                className="sr-only"
                              />
                              <span
                                className={`h-2 w-2 rounded-full transition-transform sm:h-2.5 sm:w-2.5 ${
                                  checked
                                    ? "scale-100 bg-white"
                                    : "scale-0 bg-transparent"
                                }`}
                              />
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {err && (
                  <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{err}</span>
                  </p>
                )}
              </div>
            );
          })}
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
          onClick={onBack}
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{backLabel}</span>
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={handleContinue}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-xs transition disabled:cursor-not-allowed disabled:opacity-60 ${
            isFinalSubmit
              ? "bg-emerald-600 hover:bg-emerald-700"
              : "bg-blue-700 hover:bg-blue-800"
          }`}
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Mengirim Evaluasi...</span>
            </>
          ) : isFinalSubmit ? (
            <>
              <Send className="h-4 w-4" />
              <span>{nextLabel}</span>
            </>
          ) : (
            <>
              <span>{nextLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
