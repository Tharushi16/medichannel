"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import "./session_mode.css";

const SPECIALISTS_BY_ID = {
  "DR-ANANYA": {
    id: "DR-ANANYA",
    speciality: "Cardiology",
    name: "Dr. Ananya Perera",
    fee: "LKR 3,500",
  },
  "DR-KAVINDI": {
    id: "DR-KAVINDI",
    speciality: "Dermatology",
    name: "Dr. Kavindi Jayawardena",
    fee: "LKR 3,150",
  },
  "DR-ROHAN": {
    id: "DR-ROHAN",
    speciality: "Neurology",
    name: "Dr. Rohan Silva",
    fee: "LKR 4,000",
  },
  "DR-NIMAL": {
    id: "DR-NIMAL",
    speciality: "Pediatrics",
    name: "Dr. Nimal Perera",
    fee: "LKR 3,000",
  },
  "DR-THARINDU": {
    id: "DR-THARINDU",
    speciality: "Orthopedics",
    name: "Dr. Tharindu Wickramasinghe",
    fee: "LKR 3,550",
  },
  "DR-MEERA": {
    id: "DR-MEERA",
    speciality: "General Medicine",
    name: "Dr. Meera Subramanian",
    fee: "LKR 2,550",
  },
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

function SelectSessionConsultationContent({
  isOpen = true,
  onClose,
  onBack,
  onContinue,
  doctor = {
    id: "DR-MEERA",
    speciality: "General Medicine",
    name: "Dr. Meera Subramanian",
    fee: "LKR 2,550",
  },
  sessions = DEFAULT_SESSIONS,
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const activeDoctor = useMemo(() => {
    const queryDoctorId = searchParams?.get("doctor");
    if (queryDoctorId && SPECIALISTS_BY_ID[queryDoctorId]) {
      return SPECIALISTS_BY_ID[queryDoctorId];
    }
    return doctor;
  }, [searchParams, doctor]);

  const safeSessions =
    Array.isArray(sessions) && sessions.length > 0
      ? sessions
      : DEFAULT_SESSIONS;

  const [openState, setOpenState] = useState(isOpen);
  const [selectedSessionId, setSelectedSessionId] = useState(
    safeSessions[0]?.id || ""
  );
  const [consultationMode, setConsultationMode] = useState("PHYSICAL");

  useEffect(() => {
    setOpenState(isOpen);
  }, [isOpen]);

  useEffect(() => {
    if (
      safeSessions.length > 0 &&
      !safeSessions.some((s) => s.id === selectedSessionId)
    ) {
      setSelectedSessionId(safeSessions[0].id);
    }
  }, [safeSessions, selectedSessionId]);

  const selectedSession =
    safeSessions.find((s) => s.id === selectedSessionId) || safeSessions[0];
  const activeIndex = Math.max(
    0,
    safeSessions.findIndex((s) => s.id === selectedSession?.id)
  );
  const progressPercent =
    safeSessions.length > 1
      ? Math.round(((activeIndex + 1) / safeSessions.length) * 100)
      : 55;

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      setOpenState(false);
    }
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.push("/patient/appointments/book_appointment");
    }
  };

  const handleContinue = () => {
    const payload = {
      doctor: activeDoctor,
      session: selectedSession,
      mode: consultationMode,
    };
    if (onContinue) {
      onContinue(payload);
    } else {
      const query = new URLSearchParams({
        doctor: activeDoctor?.id || activeDoctor?.name || "DR-MEERA",
        session: selectedSession?.id || "",
        mode: consultationMode,
      }).toString();
      router.push(`/patient/appointments/review?${query}`);
    }
  };

  if (!openState) {
    return (
      <div className="session-page-bg session-center-screen">
        <div className="session-closed-card">
          <h2 className="session-closed-title">Session Selection Closed</h2>
          <p className="session-closed-sub">
            Reopen Step 2 to choose an available clinic session and consultation
            mode.
          </p>
          <div className="session-closed-actions">
            <button
              type="button"
              onClick={() => setOpenState(true)}
              className="session-continue-btn"
            >
              Reopen Session Modal
            </button>
            <button
              type="button"
              onClick={handleBack}
              className="session-back-btn"
              style={{
                border: "1px solid rgba(20, 184, 166, 0.25)",
                backgroundColor: "rgba(7, 25, 28, 0.8)",
                borderRadius: "12px",
                padding: "10px 16px",
                color: "#99f6e4",
              }}
            >
              Back to Specialists
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="session-page-bg session-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-modal-title"
    >
      <div className="session-dialog">
        {/* Header */}
        <div className="session-header">
          <div className="session-header-top">
            <div>
              <p className="session-eyebrow">
                STEP 2 OF 3 • OUTPATIENT &amp; TELEMEDICINE CHANNELING
              </p>
              <h2 id="session-modal-title" className="session-title">
                Select Session &amp; Consultation Mode
              </h2>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close modal"
              className="session-close-btn"
            >
              ✕
            </button>
          </div>

          <div className="session-progress-track">
            <div
              className="session-progress-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Body */}
        <div className="session-body">
          {/* Doctor & Fee Summary */}
          <div className="doctor-summary-box">
            <div>
              <p className="doctor-spec-label">
                {activeDoctor?.speciality || "General Medicine"}
              </p>
              <p className="doctor-name-label">
                {activeDoctor?.name || "Consultant"}
              </p>
            </div>
            <div style={{ textAlign: "right", flexShrink: 0 }}>
              <p className="doctor-fee-label">
                {activeDoctor?.fee || "LKR 2,550"}
              </p>
            </div>
          </div>

          {/* Sessions */}
          <div>
            <p className="session-section-label">SELECT AVAILABLE SESSION</p>
            <div className="session-list">
              {safeSessions.map((session) => {
                const isSelected = session.id === selectedSession?.id;
                return (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => setSelectedSessionId(session.id)}
                    className={`session-option-btn ${
                      isSelected ? "selected" : ""
                    }`}
                  >
                    <div>
                      <p className="session-date-text">
                        {session.date} • {session.timeRange}
                      </p>
                      <p className="session-meta-text">
                        Next Token:{" "}
                        <span style={{ fontWeight: 700, color: "#5eead4" }}>
                          {session.nextToken}
                        </span>{" "}
                        • Est. Consultation:{" "}
                        <span style={{ fontWeight: 700, color: "#ffffff" }}>
                          {session.estConsultation}
                        </span>
                      </p>
                    </div>

                    <span className="slots-pill">{session.slotsLeft} left</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Consultation Mode */}
          <div>
            <p className="session-section-label">
              CHOOSE CONSULTATION MODE (PHYSICAL OR ONLINE)
            </p>
            <div className="mode-grid">
              <button
                type="button"
                onClick={() => setConsultationMode("PHYSICAL")}
                className={`mode-card-btn ${
                  consultationMode === "PHYSICAL" ? "selected" : ""
                }`}
              >
                <div className="mode-top-row">
                  <div className="mode-icon-box physical">🏥</div>
                  {consultationMode === "PHYSICAL" && (
                    <span className="mode-check-circle">✓</span>
                  )}
                </div>
                <p className="mode-name">PHYSICAL</p>
                <p className="mode-desc">In-person hospital visit</p>
              </button>

              <button
                type="button"
                onClick={() => setConsultationMode("ONLINE")}
                className={`mode-card-btn ${
                  consultationMode === "ONLINE" ? "selected" : ""
                }`}
              >
                <div className="mode-top-row">
                  <div className="mode-icon-box online">📹</div>
                  {consultationMode === "ONLINE" && (
                    <span className="mode-check-circle">✓</span>
                  )}
                </div>
                <p className="mode-name">ONLINE</p>
                <p className="mode-desc">Encrypted video &amp; chat room</p>
              </button>
            </div>
          </div>

          {/* Footer Action Bar */}
          <div className="session-footer">
            <button
              type="button"
              onClick={handleBack}
              className="session-back-btn"
            >
              <span>&lt;</span>
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={handleContinue}
              className="session-continue-btn"
            >
              <span>Review &amp; Reason</span>
              <span>&gt;</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SelectSessionConsultationModal(props) {
  return (
    <Suspense
      fallback={
        <div
          className="session-page-bg session-center-screen"
          style={{ color: "#5eead4", fontSize: "14px" }}
        >
          Loading session options...
        </div>
      }
    >
      <SelectSessionConsultationContent {...props} />
    </Suspense>
  );
}