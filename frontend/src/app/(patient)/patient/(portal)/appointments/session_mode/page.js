
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Stethoscope,
  UserRound,
  FileText,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import { apiFetch, userApiError } from "../../../../../../lib/api";
import {
  formatSessionRange,
  readableStatus,
} from "../../../../../../lib/patient";

import "./session_mode.css";

// Extract a useful message from the API error.
// Handles common response formats used by fetch wrappers.
function getBookingErrorMessage(error) {
  const status =
    error?.status ??
    error?.statusCode ??
    error?.response?.status;

  const serverMessage =
    error?.response?.data?.message ??
    error?.data?.message ??
    error?.body?.message ??
    error?.message;

  // Duplicate appointment
  if (Number(status) === 409) {
    if (
      typeof serverMessage === "string" &&
      serverMessage.trim() &&
      !/^request failed with status code 409$/i.test(
        serverMessage.trim()
      )
    ) {
      return serverMessage.trim();
    }

    return "You have already booked this appointment.";
  }

  // Use a useful backend message for other errors too.
  if (
    typeof serverMessage === "string" &&
    serverMessage.trim() &&
    !/^request failed with status code \d+$/i.test(
      serverMessage.trim()
    )
  ) {
    return serverMessage.trim();
  }

  return userApiError(
    error,
    "Unable to book this appointment. Please try again."
  );
}

function SessionModeContent() {
  const router = useRouter();
  const params = useSearchParams();
  const sessionId = params.get("sessionId");

  const [session, setSession] = useState(null);
  const [doctor, setDoctor] = useState(null);
  const [timeZone, setTimeZone] = useState("UTC");
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sessionId) {
      setError("Choose a session before continuing.");
      setLoading(false);
      return;
    }

    let active = true;

    async function loadSessionData() {
      setLoading(true);
      setError("");

      try {
        const [sessionData, doctors, patient] = await Promise.all([
          apiFetch(`/sessions/${sessionId}`),
          apiFetch("/doctors/public"),
          apiFetch("/patients/me"),
        ]);

        if (!active) return;

        const selectedDoctor = (doctors || []).find(
          (item) => String(item.id) === String(sessionData.doctorId)
        );

        setSession(sessionData);
        setDoctor(selectedDoctor || null);
        setTimeZone(patient?.timeZone || "UTC");

        if (!selectedDoctor) {
          setError("The doctor for this session could not be found.");
        }
      } catch (requestError) {
        if (active) {
          setError(
            userApiError(
              requestError,
              "Unable to load the selected session."
            )
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSessionData();

    return () => {
      active = false;
    };
  }, [sessionId]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    const trimmedReason = reason.trim();

    if (trimmedReason.length < 3) {
      setError("Please enter at least 3 characters for the reason.");
      return;
    }

    if (!sessionId || !session || !doctor) {
      setError("The selected session is unavailable.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const patient = await apiFetch("/patients/me");

      const appointment = await apiFetch("/appointments", {
        method: "POST",
        body: JSON.stringify({
          sessionId: Number(sessionId),
          patientId: patient.id,
          reasonForVisit: trimmedReason,
        }),
      });

      if (!appointment?.id) {
        throw new Error(
          "The booking response did not contain an appointment ID."
        );
      }

      router.push(
        `/patient/appointments/receipt?appointmentId=${appointment.id}`
      );
    } catch (requestError) {
      setError(getBookingErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  const fee = Number(
    session?.consultationFee ?? doctor?.consultationFee ?? 0
  );

  if (loading) {
    return (
      <main className="session-mode-page">
        <div className="session-loading-card">
          <LoaderCircle className="session-loading-icon" size={38} />
          <h2>Loading session details</h2>
          <p>Please wait while we retrieve your selected appointment.</p>
        </div>
      </main>
    );
  }

  if (!session || !doctor) {
    return (
      <main className="session-mode-page">
        <div className="session-unavailable-card" role="alert">
          <div className="session-unavailable-icon">
            <AlertCircle size={30} />
          </div>

          <h1>Session unavailable</h1>

          <p>
            {error || "This session is no longer available."}
          </p>

          <button
            type="button"
            className="session-primary-button"
            onClick={() =>
              router.push("/patient/appointments/book_appointment")
            }
          >
            <ArrowLeft size={17} />
            Find another session
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="session-mode-page">
      {/* Page heading */}
      <header className="session-page-header">
        <div className="session-step-label">
          <span className="session-step-number">02</span>
          APPOINTMENT BOOKING
        </div>

        <h1>Confirm your appointment</h1>

        <p>
          Review your selected session and provide the reason for your visit.
        </p>

        <div className="session-progress">
          <div className="session-progress-step completed">
            <span><CheckCircle2 size={15} /></span>
            Select session
          </div>

          <div className="session-progress-line active" />

          <div className="session-progress-step current">
            <span>2</span>
            Confirm details
          </div>

          <div className="session-progress-line" />

          <div className="session-progress-step">
            <span>3</span>
            Receipt
          </div>
        </div>
      </header>

      <div className="session-mode-layout">
        {/* Appointment information */}
        <section className="session-information-card">
          <div className="session-card-heading">
            <div className="session-heading-icon">
              <CalendarDays size={21} />
            </div>

            <div>
              <h2>Selected session</h2>
              <p>Review your appointment information</p>
            </div>
          </div>

          <div className="session-doctor-profile">
            <div className="session-doctor-avatar">
              <UserRound size={30} />
            </div>

            <div className="session-doctor-details">
              <span className="session-doctor-speciality">
                {doctor.specialisationName || "Medical specialist"}
              </span>

              <h3>{doctor.fullName || "Doctor"}</h3>

              <span className="session-doctor-role">
                <Stethoscope size={14} />
                Medical professional
              </span>
            </div>
          </div>

          <div className="session-information-divider" />

          <div className="session-detail-list">
            <div className="session-information-item">
              <div className="session-detail-icon">
                <CalendarDays size={19} />
              </div>

              <div>
                <span className="session-detail-label">Date and time</span>
                <strong>
                  {formatSessionRange(session, timeZone)}
                </strong>
              </div>
            </div>

            <div className="session-information-item">
              <div className="session-detail-icon">
                <Clock3 size={19} />
              </div>

              <div>
                <span className="session-detail-label">Session type</span>
                <strong>
                  {readableStatus(session.sessionType)}
                </strong>
              </div>
            </div>

            <div className="session-information-item">
              <div className="session-detail-icon">
                <CheckCircle2 size={19} />
              </div>

              <div>
                <span className="session-detail-label">Session status</span>
                <strong className="session-status-text">
                  {readableStatus(session.status)}
                </strong>
              </div>
            </div>
          </div>

          <div className="session-fee-box">
            <div className="session-fee-icon">
              <CreditCard size={22} />
            </div>

            <div>
              <span>Consultation fee</span>
              <strong>
                LKR {fee.toLocaleString("en-LK")}
              </strong>
            </div>
          </div>
        </section>

        {/* Booking form */}
        <section className="session-form-card">
          <div className="session-card-heading">
            <div className="session-heading-icon">
              <FileText size={21} />
            </div>

            <div>
              <h2>Reason for visit</h2>
              <p>Tell the doctor why you need a consultation</p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="session-form-field">
              <label htmlFor="reason">
                Describe your reason
                <span className="required-mark">*</span>
              </label>

              <p className="session-field-description">
                Briefly explain your symptoms or the medical assistance
                you need.
              </p>

              <textarea
                id="reason"
                name="reason"
                required
                minLength={3}
                maxLength={2000}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  if (error) setError("");
                }}
                placeholder="Example: I have been experiencing headaches and dizziness..."
                className="session-reason-input"
                disabled={saving}
              />

              <div className="session-character-count">
                <span>Minimum 3 characters</span>
                <span>{reason.length}/2000</span>
              </div>
            </div>

            {error && (
              <div className="session-form-error" role="alert">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            <div className="session-form-note">
              <AlertCircle size={17} />
              <p>
                Please provide accurate information to help the doctor
                understand your medical concern.
              </p>
            </div>

            <div className="session-form-actions">
              <button
                type="button"
                disabled={saving}
                onClick={() => router.back()}
                className="session-back-button"
              >
                <ArrowLeft size={17} />
                Back
              </button>

              <button
                type="submit"
                disabled={saving || reason.trim().length < 3}
                className="session-confirm-button"
              >
                {saving ? (
                  <>
                    <LoaderCircle className="session-button-spinner" size={18} />
                    Booking...
                  </>
                ) : (
                  <>
                    Confirm appointment
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      </div>

      <div className="session-security-note">
        <CheckCircle2 size={16} />
        Your appointment information is submitted securely.
      </div>
    </main>
  );
}

export default function SessionModePage() {
  return (
    <Suspense
      fallback={
        <main className="session-mode-page">
          <div className="session-loading-card">
            <LoaderCircle className="session-loading-icon" size={38} />
            <h2>Loading session</h2>
            <p>Please wait...</p>
          </div>
        </main>
      }
    >
      <SessionModeContent />
    </Suspense>
  );
}
