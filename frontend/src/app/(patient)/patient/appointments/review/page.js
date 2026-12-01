"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PatientShell from "../../../../../components/layout/PatientShell";
import { apiFetch, userApiError } from "../../../../../lib/api";

function PrescriptionList({ prescriptions, legacyPrescription }) {
  if (prescriptions?.length) {
    return <ul className="mt-1 list-disc space-y-1 rounded-lg bg-slate-50 p-3 pl-8 text-sm text-slate-600">{prescriptions.map((item, index) => <li key={`${item.name}-${index}`}><span className="font-semibold">{item.name}</span> — {item.dosage}, {item.frequency}, {item.duration}</li>)}</ul>;
  }
  return <span>{legacyPrescription || "Not recorded"}</span>;
}

/** Reads a completed consultation from the ownership-protected API for printing or review. */
export default function ConsultationReviewPage() {
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setOpenState(isOpen);
  }, [isOpen]);

  const activeDoctor = useMemo(() => {
    if (doctor) return doctor;
    const queryDoctor = searchParams?.get("doctor") || "DR-NIMAL";
    return SPECIALISTS_BY_ID[queryDoctor] || SPECIALISTS_BY_ID["DR-NIMAL"];
  }, [doctor, searchParams]);

  const activeSession = useMemo(() => {
    if (session) return session;
    const doctorSessions =
      SESSIONS_BY_DOCTOR[activeDoctor?.id] || DEFAULT_SESSIONS;
    const querySession = searchParams?.get("session");
    if (querySession) {
      const matched = doctorSessions.find((s) => s.id === querySession);
      if (matched) return matched;
    }
    return doctorSessions[0];
  }, [session, activeDoctor?.id, searchParams]);

  const consultationMode = useMemo(() => {
    const raw = (
      mode ||
      searchParams?.get("mode") ||
      (activeDoctor?.id === "DR-KAVINDI" ? "ONLINE" : "PHYSICAL")
    ).toUpperCase();
    return raw === "ONLINE" ? "ONLINE" : "PHYSICAL";
  }, [mode, searchParams, activeDoctor?.id]);

  const consultationFee = activeDoctor?.consultationFee ?? 2500;
  const totalPayable = consultationFee + SERVICE_CHARGE;

  const handleClose = useCallback(() => {
    if (onClose) {
      onClose();
    } else {
      setOpenState(false);
    }
  }, [onClose]);

  useEffect(() => {
    if (!openState) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openState, handleClose]);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      const query = new URLSearchParams({
        doctor: activeDoctor?.id || "DR-NIMAL",
      }).toString();
      router.push(`/patient/appointments/session?${query}`);
    }
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    const trimmedReason = reason.trim();
    if (trimmedReason.length < MIN_REASON_LENGTH) {
      setError(REASON_ERROR_MESSAGE);
      return;
    }

    setError("");
    setIsSubmitting(true);

    const payload = {
      patient,
      doctor: activeDoctor,
      session: activeSession,
      mode: consultationMode,
      reason: trimmedReason,
      consultationFee,
      serviceCharge: SERVICE_CHARGE,
      totalPayable,
    };

    try {
      if (onConfirm) {
        await onConfirm(payload);
      } else {
        const query = new URLSearchParams({
          doctor: activeDoctor?.id || "DR-NIMAL",
          session: activeSession?.id || "",
          mode: consultationMode,
          reason: trimmedReason,
          total: String(totalPayable),
          paid: "true",
        }).toString();
        router.push(`/patient/appointments/confirm_recipt?${query}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!openState) {
    return (
      <div className="dotted-bg screen-center">
        <div className="closed-card">
          <h2 className="closed-title">Fee Summary Closed</h2>
          <p className="closed-sub">
            Reopen Step 3 to enter your symptoms and confirm your appointment.
          </p>
          <div className="closed-actions">
            <button
              type="button"
              onClick={() => setOpenState(true)}
              className="btn-primary"
            >
              Reopen Summary Modal
            </button>
            <button
              type="button"
              onClick={handleBack}
              className="btn-secondary"
            >
              Back to Sessions
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <PatientShell title="Consultation summary" subtitle="Read or print your completed consultation record.">
    {error && <p className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
    {record && <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs uppercase tracking-wide text-teal-700">Appointment #{record.appointmentId}</p><h2 className="mt-1 text-xl font-semibold">Completed consultation</h2></div><button type="button" onClick={printSummary} className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white">Print summary</button></div><dl className="mt-6 grid gap-5">{[["Diagnosis", record.diagnosisSummary], ["Advice", record.advice], ["Consultation notes", record.consultationNotes]].map(([label, value]) => <div key={label}><dt className="font-semibold text-slate-700">{label}</dt><dd className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{value || "Not recorded"}</dd></div>)}<div><dt className="font-semibold text-slate-700">Prescriptions</dt><dd><PrescriptionList prescriptions={record.prescriptions} legacyPrescription={record.prescription} /></dd></div></dl><Link href="/patient/appointments/appointments_history" className="mt-6 inline-block text-sm font-semibold text-teal-700">Back to appointments</Link></section>}
  </PatientShell>;
}

export default function ReasonFeeSummaryModal(props) {
  return (
    <Suspense
      fallback={
        <div className="dotted-bg screen-center" style={{ color: "#5eead4", fontSize: "14px" }}>
          Loading fee summary...
        </div>
      }
    >
      <ReasonFeeSummaryContent {...props} />
    </Suspense>
  );
}