
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  CalendarDays,
  Clock3,
  CreditCard,
  UserRound,
  Stethoscope,
  Hash,
  ArrowRight,
  FileText,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { apiFetch, userApiError } from "../../../../../../lib/api";
import {
  formatPatientDate,
  formatSessionRange,
  readableStatus,
} from "../../../../../../lib/patient";

import "./receipt.css";

function getAppointmentStatus(status) {
  const value = String(status || "").toUpperCase();

  if (value === "CANCELLED") {
    return {
      label: "Cancelled",
      icon: AlertCircle,
      className: "receipt-status-cancelled",
    };
  }

  if (value === "COMPLETED") {
    return {
      label: "Completed",
      icon: CheckCircle2,
      className: "receipt-status-completed",
    };
  }

  if (value === "NO_SHOW") {
    return {
      label: "No show",
      icon: AlertCircle,
      className: "receipt-status-cancelled",
    };
  }

  if (value === "IN_CONSULTATION") {
    return {
      label: "In consultation",
      icon: CheckCircle2,
      className: "receipt-status-completed",
    };
  }

  return {
    label: readableStatus(status || "BOOKED"),
    icon: CheckCircle2,
    className: "receipt-status-confirmed",
  };
}

function ReceiptContent() {
  const params = useSearchParams();
  const appointmentId = params.get("appointmentId");

  const [data, setData] = useState(null);
  const [timeZone, setTimeZone] = useState("UTC");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadReceipt() {
      if (!appointmentId) {
        setError("No appointment reference was provided.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        // The appointment is the essential receipt record.
        const appointment = await apiFetch(
          `/appointments/${appointmentId}`
        );

        if (!active) return;

        // Supporting information should not prevent the receipt loading.
        const [sessionsResult, doctorsResult, patientResult] =
          await Promise.allSettled([
            apiFetch("/sessions"),
            apiFetch("/doctors/public"),
            apiFetch("/patients/me"),
          ]);

        if (!active) return;

        const sessions =
          sessionsResult.status === "fulfilled" &&
          Array.isArray(sessionsResult.value)
            ? sessionsResult.value
            : [];

        const doctors =
          doctorsResult.status === "fulfilled" &&
          Array.isArray(doctorsResult.value)
            ? doctorsResult.value
            : [];

        const patient =
          patientResult.status === "fulfilled"
            ? patientResult.value
            : null;

        const session = sessions.find(
          (item) =>
            String(item.id) === String(appointment.sessionId)
        );

        const doctor = doctors.find(
          (item) =>
            String(item.id) === String(session?.doctorId)
        );

        setTimeZone(patient?.timeZone || "UTC");

        setData({
          appointment,
          session: session || null,
          doctor: doctor || null,
        });
      } catch (requestError) {
        if (active) {
          setError(
            userApiError(
              requestError,
              "Unable to load your booking confirmation."
            )
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadReceipt();

    return () => {
      active = false;
    };
  }, [appointmentId]);

  if (loading) {
    return (
      <section className="receipt-page">
        <div className="receipt-state-card">
          <LoaderCircle className="receipt-loading-icon" size={34} />
          <h2>Loading your confirmation</h2>
          <p>
            Please wait while we retrieve your appointment details.
          </p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="receipt-page">
        <div className="receipt-state-card receipt-error-card" role="alert">
          <div className="receipt-state-icon receipt-error-icon">
            <AlertCircle size={30} />
          </div>

          <h2>Unable to load confirmation</h2>
          <p>{error}</p>

          <Link href="/patient/dashboard" className="receipt-primary-button">
            Back to dashboard
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    );
  }

  if (!data) return null;

  const { appointment, session, doctor } = data;
  const appointmentStatus = getAppointmentStatus(
    appointment.appointmentStatus
  );
  const StatusIcon = appointmentStatus.icon;

  return (
    <section className="receipt-page">
      <div className="receipt-container">
        <div className="receipt-success-heading">
          <div className="receipt-success-icon">
            <CheckCircle2 size={34} />
          </div>

          <p className="receipt-eyebrow">
            Booking confirmation
          </p>

          <h1>Your appointment details</h1>

          <p className="receipt-intro">
            Your booking information is shown below. Keep your
            appointment reference for future use.
          </p>
        </div>

        <div className="receipt-card">
          <div className="receipt-card-header">
            <div>
              <div className="receipt-brand">
                <span className="receipt-brand-icon">
                  <FileText size={19} />
                </span>
                <span>MediChannel</span>
              </div>

              <p className="receipt-card-subtitle">
                Appointment receipt
              </p>
            </div>

            <div
              className={`receipt-confirmed-badge ${appointmentStatus.className}`}
            >
              <StatusIcon size={15} />
              {appointmentStatus.label}
            </div>
          </div>

          <div className="receipt-highlights">
            <div className="receipt-highlight receipt-highlight-primary">
              <div className="receipt-highlight-icon">
                <Hash size={17} />
              </div>

              <p className="receipt-highlight-label">
                Appointment number
              </p>

              <p className="receipt-highlight-value receipt-highlight-number">
                #{appointment.appointmentNumber ?? appointment.id}
              </p>
            </div>

            <div className="receipt-highlight">
              <div className="receipt-highlight-icon">
                <FileText size={17} />
              </div>

              <p className="receipt-highlight-label">
                Booking reference
              </p>

              <p className="receipt-highlight-value">
                APT-{appointment.id}
              </p>
            </div>

            <div className="receipt-highlight">
              <div className="receipt-highlight-icon">
                <CreditCard size={17} />
              </div>

              <p className="receipt-highlight-label">
                Payment status
              </p>

              <p className="receipt-highlight-value">
                {readableStatus(appointment.paymentStatus || "UNKNOWN")}
              </p>
            </div>
          </div>

          <div className="receipt-section">
            <div className="receipt-section-heading">
              <span className="receipt-section-icon">
                <Stethoscope size={18} />
              </span>

              <h2>Doctor information</h2>
            </div>

            <div className="receipt-doctor-card">
              <div className="receipt-doctor-avatar">
                <UserRound size={28} />
              </div>

              <div className="receipt-doctor-info">
                <p className="receipt-doctor-name">
                  {doctor?.fullName || "Doctor details unavailable"}
                </p>

                <p className="receipt-doctor-speciality">
                  {doctor?.specialisationName ||
                    "Specialisation not available"}
                </p>
              </div>
            </div>
          </div>

          <div className="receipt-section">
            <div className="receipt-section-heading">
              <span className="receipt-section-icon">
                <CalendarDays size={18} />
              </span>

              <h2>Appointment details</h2>
            </div>

            <div className="receipt-details">
              <div className="receipt-detail-row">
                <div className="receipt-detail-label">
                  <CalendarDays size={16} />
                  <span>Session</span>
                </div>

                <p className="receipt-detail-value">
                  {session
                    ? formatSessionRange(session, timeZone)
                    : "Session details unavailable"}
                </p>
              </div>

              <div className="receipt-detail-row">
                <div className="receipt-detail-label">
                  <Clock3 size={16} />
                  <span>Estimated time</span>
                </div>

                <p className="receipt-detail-value">
                  {appointment.estimatedAt
                    ? formatPatientDate(
                        appointment.estimatedAt,
                        {
                          dateStyle: "medium",
                          timeStyle: "short",
                        },
                        timeZone
                      )
                    : "Not available"}
                </p>
              </div>

              <div className="receipt-detail-row">
                <div className="receipt-detail-label">
                  <CheckCircle2 size={16} />
                  <span>Appointment status</span>
                </div>

                <p className="receipt-detail-value receipt-status-value">
                  {appointmentStatus.label}
                </p>
              </div>
            </div>
          </div>

          <div className="receipt-note">
            <AlertCircle size={18} />
            <p>
              Please keep your appointment number and booking reference.
              You can view your appointment details anytime from your
              appointment history.
            </p>
          </div>

          <div className="receipt-actions">
            <Link
              href="/patient/dashboard"
              className="receipt-primary-button"
            >
              View dashboard
              <ArrowRight size={17} />
            </Link>

            <Link
              href="/patient/appointments/appointments_history"
              className="receipt-secondary-button"
            >
              View appointment history
            </Link>
          </div>

          <p className="receipt-footer-text">
            Thank you for choosing MediChannel.
          </p>
        </div>
      </div>
    </section>
  );
}

export default function ReceiptPage() {
  return (
    <Suspense
      fallback={
        <section className="receipt-page">
          <div className="receipt-state-card">
            <LoaderCircle className="receipt-loading-icon" size={34} />
            <h2>Loading your confirmation</h2>
            <p>Please wait...</p>
          </div>
        </section>
      }
    >
      <ReceiptContent />
    </Suspense>
  );
}
