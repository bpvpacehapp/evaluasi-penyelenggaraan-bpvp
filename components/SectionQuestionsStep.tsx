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
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
            {subtitle}
          </p>
        )}
      </div>

      {questions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          Tidak ada pertanyaan pada bagian ini.
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q, idx) => {
            const val = getAnswerFor(q.id);
            const err = errors[q.id];

            return (
              <div
                key={q.id}
                id={`q-card-${q.id}`}
                className={`rounded-2xl border p-4 transition sm:p-5 ${
                  err
                    ? "border-red-300 bg-red-50/40"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm leading-relaxed font-medium whitespace-pre-line text-slate-900">
                      <span className="mr-1.5 text-slate-500">{idx + 1}.</span>
                      {q.pertanyaan}
                      {q.isRequired && (
                        <span className="ml-1 text-red-600">*</span>
                      )}
                    </div>
                    {q.panduanJawaban && (
                      <p className="mt-1 text-xs whitespace-pre-line text-slate-500">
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
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                            checked
                              ? "border-blue-500 bg-blue-50/70 text-slate-900"
                              : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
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
                            className="mt-0.5 h-4 w-4 shrink-0 accent-blue-700"
                          />
                          <span className="font-normal leading-snug">
                            {opt.label}
                          </span>
                        </label>
                      );
                    })}

                    {q.allowOther && (
                      <div
                        className={`rounded-xl border px-3.5 py-2.5 transition ${
                          val.selectedOptionIds[0] === "__OTHER__"
                            ? "border-blue-500 bg-blue-50/70"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-800">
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
                            className="h-4 w-4 shrink-0 accent-blue-700"
                          />
                          <span className="font-normal">Lainnya:</span>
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
                            className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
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
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                            checked
                              ? "border-blue-500 bg-blue-50/70 text-slate-900"
                              : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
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
                            className="mt-0.5 h-4 w-4 shrink-0 rounded accent-blue-700"
                          />
                          <span className="font-normal leading-snug">
                            {opt.label}
                          </span>
                        </label>
                      );
                    })}

                    {q.allowOther && (
                      <div
                        className={`rounded-xl border px-3.5 py-2.5 transition ${
                          val.selectedOptionIds.includes("__OTHER__")
                            ? "border-blue-500 bg-blue-50/70"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-800">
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
                            className="h-4 w-4 shrink-0 rounded accent-blue-700"
                          />
                          <span className="font-normal">Lainnya:</span>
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
                            className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}

                {q.tipe === "LINEAR_SCALE" && (
                  <div className="space-y-2.5 pt-1">
                    {(q.scaleMinLabel || q.scaleMaxLabel) && (
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span>{q.scaleMinLabel}</span>
                        <span className="text-right">{q.scaleMaxLabel}</span>
                      </div>
                    )}
                    <div
                      className="grid gap-1 sm:gap-2"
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
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              upsertAnswer({
                                ...val,
                                selectedOptionIds: [opt.id],
                              })
                            }
                            className="group flex flex-col items-center gap-1.5 rounded-lg py-1.5 transition hover:bg-slate-50 focus:outline-none"
                          >
                            <span
                              className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition sm:h-8 sm:w-8 ${
                                checked
                                  ? "border-blue-700 bg-blue-700"
                                  : "border-slate-300 bg-white group-hover:border-blue-400"
                              }`}
                            >
                              {checked && (
                                <span className="h-2.5 w-2.5 rounded-full bg-white" />
                              )}
                            </span>
                            <span
                              className={`text-center text-xs ${
                                checked
                                  ? "font-semibold text-blue-800"
                                  : "font-normal text-slate-600"
                              }`}
                            >
                              {optLabel}
                            </span>
                          </button>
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
