"use client";

import React, { useState, useEffect, useMemo, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import "./review.css";

const SPECIALISTS_BY_ID = {
  "DR-ANANYA": {
    id: "DR-ANANYA",
    speciality: "Cardiology",
    name: "Dr. Ananya Perera",
    consultationFee: 3500,
  },
  "DR-KAVINDI": {
    id: "DR-KAVINDI",
    speciality: "Dermatology",
    name: "Dr. Kavindi Jayawardena",
    consultationFee: 2800,
  },
  "DR-ROHAN": {
    id: "DR-ROHAN",
    speciality: "Neurology",
    name: "Dr. Rohan Silva",
    consultationFee: 3800,
  },
  "DR-NIMAL": {
    id: "DR-NIMAL",
    speciality: "Pediatrics",
    name: "Dr. Nimal Fernando",
    consultationFee: 2500,
  },
  "DR-THARINDU": {
    id: "DR-THARINDU",
    speciality: "Orthopedics",
    name: "Dr. Tharindu Wickramasinghe",
    consultationFee: 3200,
  },
  "DR-MEERA": {
    id: "DR-MEERA",
    speciality: "General Medicine",
    name: "Dr. Meera Subramanian",
    consultationFee: 2200,
  },
};

const SESSIONS_BY_DOCTOR = {
  "DR-NIMAL": [
    {
      id: "nimal-sess-1",
      date: "2026-11-19",
      timeRange: "09:30 AM - 12:30 PM",
      nextToken: "#05",
      estConsultation: "10:50 AM",
      slotsLeft: 9,
    },
  ],
  "DR-KAVINDI": [
    {
      id: "kavindi-sess-1",
      date: "2026-11-20",
      timeRange: "10:30 AM - 01:30 PM",
      nextToken: "#06",
      estConsultation: "11:40 AM",
      slotsLeft: 7,
    },
  ],
  "DR-ROHAN": [
    {
      id: "rohan-sess-1",
      date: "2026-11-19",
      timeRange: "02:30 PM - 05:30 PM",
      nextToken: "#11",
      estConsultation: "04:00 PM",
      slotsLeft: 5,
    },
  ],
  "DR-ANANYA": [
    {
      id: "ananya-sess-1",
      date: "2026-11-19",
      timeRange: "09:30 AM - 12:30 PM",
      nextToken: "#08",
      estConsultation: "11:12 AM",
      slotsLeft: 6,
    },
  ],
};

const DEFAULT_SESSIONS = [
  {
    id: "sess-1",
    date: "2026-11-19",
    timeRange: "05:00 PM - 08:00 PM",
    nextToken: "#13",
    estConsultation: "07:00 PM",
    slotsLeft: 8,
  },
  {
    id: "sess-2",
    date: "2026-11-21",
    timeRange: "09:30 AM - 12:30 PM",
    nextToken: "#05",
    estConsultation: "10:15 AM",
    slotsLeft: 12,
  },
];

const SERVICE_CHARGE = 350;
const MIN_REASON_LENGTH = 5;
const REASON_ERROR_MESSAGE =
  "Please briefly describe your reason for visit (at least 5 characters).";

function formatLkr(amount) {
  return `LKR ${Number(amount || 0).toLocaleString("en-US")}`;
}

function ReasonFeeSummaryContent({
  isOpen = true,
  onClose,
  onBack,
  onConfirm,
  patient = {
    name: "Kasun Dissanayake",
    id: "PAT-9042",
  },
  doctor,
  session,
  mode,
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [openState, setOpenState] = useState(isOpen);
  const [reason, setReason] = useState("");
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reason-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="dotted-bg modal-overlay"
    >
      <div className="summary-dialog">
        {/* Header */}
        <div className="dialog-header">
          <div>
            <p className="dialog-eyebrow">
              STEP 3 OF 3 • OUTPATIENT &amp; TELEMEDICINE CHANNELING
            </p>
            <h2 id="reason-modal-title" className="dialog-title">
              Reason for Visit &amp; Fee Summary
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="dialog-close-btn"
          >
            ✕
          </button>
        </div>

        {/* Full Progress Bar */}
        <div className="progress-full" />

        {/* Form */}
        <form onSubmit={handleConfirm} noValidate className="dialog-form">
          <div>
            <label htmlFor="reason-for-visit" className="field-label">
              REASON FOR VISIT / PRIMARY SYMPTOMS *
            </label>
            <textarea
              id="reason-for-visit"
              rows={4}
              value={reason}
              onChange={(e) => {
                const nextValue = e.target.value;
                setReason(nextValue);
                if (error && nextValue.trim().length >= MIN_REASON_LENGTH) {
                  setError("");
                }
              }}
              placeholder="Describe your symptoms, follow-up purpose, or specific concerns for the doctor..."
              className={`reason-textarea ${error ? "error" : ""}`}
            />
            {error && <p className="error-text">{error}</p>}
          </div>

          {/* Appointment & Fee Breakdown */}
          <div className="breakdown-card">
            <div className="summary-row">
              <span className="row-label">Patient</span>
              <span className="row-value">
                {patient.name} ({patient.id})
              </span>
            </div>

            <div className="summary-row">
              <span className="row-label">Consultant &amp; Mode</span>
              <span className="row-value">
                {activeDoctor.name} • {consultationMode}
              </span>
            </div>

            <div className="summary-row">
              <span className="row-label">
                Session Date &amp; Estimated Time
              </span>
              <span className="row-value-teal">
                {activeSession.date} at ~{activeSession.estConsultation}
              </span>
            </div>

            <div className="fees-section">
              <div className="summary-row">
                <span className="row-label-light">Doctor Consultation Fee</span>
                <span className="row-value-fee">
                  {formatLkr(consultationFee)}
                </span>
              </div>

              <div className="summary-row">
                <span className="row-label-light">
                  Hospital Digital &amp; Service Charge
                </span>
                <span className="row-value-fee">
                  {formatLkr(SERVICE_CHARGE)}
                </span>
              </div>
            </div>

            <div className="total-row">
              <span className="total-label">Total Payable</span>
              <span className="total-amount">{formatLkr(totalPayable)}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="dialog-footer">
            <button
              type="button"
              onClick={handleBack}
              className="btn-secondary"
            >
              <span>&lt;</span>
              <span>Back</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary"
            >
              <svg
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75L11.25 15 15 9.75m6 2.25a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>
                {isSubmitting
                  ? "Confirming..."
                  : `Confirm & Pay ${formatLkr(totalPayable)}`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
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