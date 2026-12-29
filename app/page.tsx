"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  InstructorSectionStep,
  type InstructorDraftAnswer,
} from "@/components/InstructorSectionStep";
import { SectionQuestionsStep } from "@/components/SectionQuestionsStep";
import {
  StepIndicator,
  type EvaluasiFlowStepItem,
  type EvaluasiFlowStepKey,
} from "@/components/StepIndicator";
import { SuccessStep } from "@/components/SuccessStep";
import { TrainingStep } from "@/components/TrainingStep";
import type {
  EvaluasiConfigPayload,
  EvaluasiSubmissionSuccess,
} from "@/lib/types";
import type { RawAnswerInput } from "@/lib/validation";

export default function HomePage() {
  const [config, setConfig] = useState<EvaluasiConfigPayload>({
    durasiHariSetelahSelesai: 5,
    activePakets: [],
    programs: [],
    syncedAt: "",
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [step, setStep] = useState<EvaluasiFlowStepKey>("pelatihan");
  const [selectedTahun, setSelectedTahun] = useState("ALL");
  const [selectedPaketId, setSelectedPaketId] = useState("");
  const [selectedProgramId, setSelectedProgramId] = useState("");
  const [selectedEvaluasiPaketId, setSelectedEvaluasiPaketId] = useState("");

  const [pendaftaranAnswers, setPendaftaranAnswers] = useState<RawAnswerInput[]>([]);
  const [programAnswers, setProgramAnswers] = useState<RawAnswerInput[]>([]);
  const [instrukturDrafts, setInstrukturDrafts] = useState<InstructorDraftAnswer[]>([]);
  const [penyelenggaraanAnswers, setPenyelenggaraanAnswers] = useState<RawAnswerInput[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successResult, setSuccessResult] =
    useState<EvaluasiSubmissionSuccess | null>(null);

  const idempotencyKeyRef = useRef("");
  useEffect(() => {
    if (typeof crypto !== "undefined" && !idempotencyKeyRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }
  }, []);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/evaluasi-config", { cache: "no-store" });
      const json = (await res.json()) as {
        success: boolean;
        data?: EvaluasiConfigPayload;
        message?: string;
      };
      if (!res.ok || !json.success || !json.data) {
        throw new Error(
          json.message || "Gagal memuat konfigurasi evaluasi pelatihan."
        );
      }
      setConfig(json.data);
      if (json.data.activePakets.length === 1) {
        setSelectedEvaluasiPaketId(json.data.activePakets[0].id);
      }
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memuat konfigurasi evaluasi."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const selectedProgram = useMemo(
    () => config.programs.find((p) => p.id === selectedProgramId) ?? null,
    [config.programs, selectedProgramId]
  );

  const selectedEvalPaket = useMemo(() => {
    if (config.activePakets.length === 1) return config.activePakets[0];
    return (
      config.activePakets.find((p) => p.id === selectedEvaluasiPaketId) ?? null
    );
  }, [config.activePakets, selectedEvaluasiPaketId]);

  const effectiveEvalPaketId = selectedEvalPaket?.id ?? "";

  const flowSteps = useMemo<EvaluasiFlowStepItem[]>(() => {
    const items: EvaluasiFlowStepItem[] = [
      { key: "pelatihan", label: "Program", short: "Program" },
    ];
    if (!selectedEvalPaket || selectedEvalPaket.sections.PENDAFTARAN.length > 0) {
      items.push({ key: "pendaftaran", label: "Pendaftaran", short: "Daftar" });
    }
    if (!selectedEvalPaket || selectedEvalPaket.sections.PROGRAM.length > 0) {
      items.push({ key: "program", label: "Materi & Kurikulum", short: "Materi" });
    }
    if (
      !selectedEvalPaket ||
      (selectedEvalPaket.sections.INSTRUKTUR.length > 0 &&
        (!selectedProgram || selectedProgram.instrukturs.length > 0))
    ) {
      items.push({ key: "instruktur", label: "Instruktur", short: "Instruktur" });
    }
    if (
      !selectedEvalPaket ||
      selectedEvalPaket.sections.PENYELENGGARAAN.length > 0
    ) {
      items.push({
        key: "penyelenggaraan",
        label: "Penyelenggaraan",
        short: "Sarana",
      });
    }
    items.push({ key: "selesai", label: "Selesai", short: "Selesai" });
    return items;
  }, [selectedEvalPaket, selectedProgram]);

  const getNextFlowStep = (current: EvaluasiFlowStepKey): EvaluasiFlowStepKey => {
    const idx = flowSteps.findIndex((s) => s.key === current);
    if (idx === -1 || idx + 1 >= flowSteps.length) return "selesai";
    return flowSteps[idx + 1].key;
  };

  const getPrevFlowStep = (current: EvaluasiFlowStepKey): EvaluasiFlowStepKey => {
    const idx = flowSteps.findIndex((s) => s.key === current);
    if (idx <= 0) return "pelatihan";
    return flowSteps[idx - 1].key;
  };

  const isLastQuestionStep = (key: EvaluasiFlowStepKey): boolean => {
    return getNextFlowStep(key) === "selesai";
  };

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const submitEvaluasi = async () => {
    if (!selectedProgram || !selectedEvalPaket) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (idempotencyKeyRef.current) {
        headers["x-idempotency-key"] = idempotencyKeyRef.current;
      }

      const res = await fetch("/api/evaluasi", {
        method: "POST",
        headers,
        body: JSON.stringify({
          evaluasiPaketId: selectedEvalPaket.id,
          paketId: selectedPaketId,
          paketPelatihanProgramId: selectedProgramId,
          pendaftaran: pendaftaranAnswers,
          program: programAnswers,
          instruktur: instrukturDrafts,
          penyelenggaraan: penyelenggaraanAnswers,
        }),
      });

      const json = (await res.json()) as {
        success: boolean;
        data?: EvaluasiSubmissionSuccess;
        message?: string;
      };

      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || "Gagal mengirim evaluasi pelatihan.");
      }

      setSuccessResult(json.data);
      setStep("selesai");
      scrollToTop();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengirim evaluasi."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const advanceFromStep = (current: EvaluasiFlowStepKey) => {
    const next = getNextFlowStep(current);
    if (next === "selesai") {
      void submitEvaluasi();
    } else {
      setStep(next);
      scrollToTop();
    }
  };

  const handleRestart = () => {
    setStep("pelatihan");
    setSelectedPaketId("");
    setSelectedProgramId("");
    if (config.activePakets.length !== 1) {
      setSelectedEvaluasiPaketId("");
    }
    setPendaftaranAnswers([]);
    setProgramAnswers([]);
    setInstrukturDrafts([]);
    setPenyelenggaraanAnswers([]);
    setSubmitError(null);
    setSuccessResult(null);
    if (typeof crypto !== "undefined") {
      idempotencyKeyRef.current = crypto.randomUUID();
    }
    scrollToTop();
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col px-3.5 py-5 sm:px-6 sm:py-8">
      <header className="mb-5 text-center">
        <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase">
          BPVP Banda Aceh
        </p>
        <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Evaluasi Penyelenggaraan Pelatihan Vokasi
        </h1>
      </header>

      <section className="mb-4 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs sm:p-4">
        <StepIndicator steps={flowSteps} currentStep={step} />
      </section>

      <section className="flex-1 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        {step === "pelatihan" && (
          <TrainingStep
            durasiHariSetelahSelesai={config.durasiHariSetelahSelesai}
            programs={config.programs}
            activePakets={config.activePakets}
            loading={loading}
            error={loadError}
            onRetry={loadConfig}
            selectedTahun={selectedTahun}
            onSelectTahun={(tahun) => {
              setSelectedTahun(tahun);
              setSelectedPaketId("");
              setSelectedProgramId("");
              setInstrukturDrafts([]);
            }}
            selectedPaketId={selectedPaketId}
            onSelectPaket={(paketId) => {
              setSelectedPaketId(paketId);
              setSelectedProgramId("");
              setInstrukturDrafts([]);
            }}
            selectedProgramId={selectedProgramId}
            onSelectProgram={(programId) => {
              setSelectedProgramId(programId);
              setInstrukturDrafts([]);
            }}
            selectedEvaluasiPaketId={effectiveEvalPaketId}
            onSelectEvaluasiPaket={setSelectedEvaluasiPaketId}
            onNext={() => advanceFromStep("pelatihan")}
          />
        )}

        {step === "pendaftaran" && selectedEvalPaket && (
          <SectionQuestionsStep
            title="Bagian 1: Pendaftaran Pelatihan"
            subtitle="Evaluasi terhadap proses informasi, pendaftaran, dan seleksi pelatihan."
            questions={selectedEvalPaket.sections.PENDAFTARAN}
            answers={pendaftaranAnswers}
            onChangeAnswers={setPendaftaranAnswers}
            onBack={() => {
              setStep(getPrevFlowStep("pendaftaran"));
              scrollToTop();
            }}
            onNext={() => advanceFromStep("pendaftaran")}
            isFinalSubmit={isLastQuestionStep("pendaftaran")}
            submitting={submitting}
            submitError={submitError}
          />
        )}

        {step === "program" && selectedEvalPaket && (
          <SectionQuestionsStep
            title="Bagian 2: Program Pelatihan"
            subtitle="Evaluasi mengenai materi, kurikulum, silabus, serta kesesuaian program pelatihan."
            questions={selectedEvalPaket.sections.PROGRAM}
            answers={programAnswers}
            onChangeAnswers={setProgramAnswers}
            onBack={() => {
              setStep(getPrevFlowStep("program"));
              scrollToTop();
            }}
            onNext={() => advanceFromStep("program")}
            isFinalSubmit={isLastQuestionStep("program")}
            submitting={submitting}
            submitError={submitError}
          />
        )}

        {step === "instruktur" && selectedEvalPaket && selectedProgram && (
          <InstructorSectionStep
            instrukturs={selectedProgram.instrukturs}
            questions={selectedEvalPaket.sections.INSTRUKTUR}
            drafts={instrukturDrafts}
            onChangeDrafts={setInstrukturDrafts}
            onBackToPreviousSection={() => {
              setStep(getPrevFlowStep("instruktur"));
              scrollToTop();
            }}
            onCompleteAllInstructors={() => advanceFromStep("instruktur")}
            isLastMainStep={isLastQuestionStep("instruktur")}
            submitting={submitting}
            submitError={submitError}
          />
        )}

        {step === "penyelenggaraan" && selectedEvalPaket && (
          <SectionQuestionsStep
            title="Bagian 4: Penyelenggaraan Pelatihan"
            subtitle="Evaluasi sarana prasarana, pelayanan panitia, dan penyelenggaraan pelatihan."
            questions={selectedEvalPaket.sections.PENYELENGGARAAN}
            answers={penyelenggaraanAnswers}
            onChangeAnswers={setPenyelenggaraanAnswers}
            onBack={() => {
              setStep(getPrevFlowStep("penyelenggaraan"));
              scrollToTop();
            }}
            onNext={() => advanceFromStep("penyelenggaraan")}
            nextLabel="Kirim Evaluasi"
            isFinalSubmit={true}
            submitting={submitting}
            submitError={submitError}
          />
        )}

        {step === "selesai" && successResult && (
          <SuccessStep result={successResult} onRestart={handleRestart} />
        )}
      </section>

      <footer className="mt-5 text-center text-[11px] text-slate-500">
        &copy; {new Date().getFullYear()} BPVP Banda Aceh &bull; Evaluasi
        Penyelenggaraan Pelatihan Vokasi
      </footer>
    </main>
  );
}
