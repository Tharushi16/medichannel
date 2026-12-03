"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, userApiError } from "../../../../../lib/api";
import {
  formatPatientDate,
  formatSessionRange,
  readableStatus,
} from "../../../../../lib/patient";

const ACTIVE_APPOINTMENT_STATUSES = ["BOOKED", "ARRIVED", "IN_CONSULTATION"];

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2";

const CARD = "rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm";

const TEXT_LINK = `rounded text-sm font-semibold text-brand-600 hover:text-brand-800 hover:underline ${FOCUS}`;

function asList(value) {
  return Array.isArray(value) ? value : [];
}

function indexById(list) {
  return new Map(list.map((item) => [String(item.id), item]));
}

// Sorts by session start, then by the estimated time, then by session date.
function appointmentTime({ appointment, session }) {
  return session?.startAt || appointment.estimatedAt || session?.sessionDate || "";
}

function byAppointmentTime(left, right) {
  return String(appointmentTime(left)).localeCompare(String(appointmentTime(right)));
}

function StatCard({ label, value, href, linkText }) {
  return (
    <article className={CARD}>
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-2 text-3xl font-extrabold text-brand-900">{value}</p>
      <Link href={href} className={`mt-3 inline-block ${TEXT_LINK}`}>
        {linkText}
      </Link>
    </article>
  );
}

/** Loads the patient's account, appointments, schedule and alerts for the dashboard. */
export default function PatientDashboardPage() {
  const [profile, setProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelBusy, setCancelBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    const [profileResult, appointmentResult, sessionResult, doctorResult, notificationResult] =
      await Promise.allSettled([
        apiFetch("/patients/me"),
        apiFetch("/appointments/mine"),
        apiFetch("/sessions"),
        apiFetch("/doctors/public"),
        apiFetch("/notifications/mine"),
      ]);

    // The profile and appointments are essential. If either fails, show an error.
    // Other failures only hide the details they provide, so the dashboard still loads.
    const essentialFailure = [profileResult, appointmentResult].find(
      (result) => result.status === "rejected"
    );
    const anyFailure = [profileResult, appointmentResult, sessionResult, doctorResult, notificationResult]
      .some((result) => result.status === "rejected");

    if (essentialFailure) {
      setError(userApiError(essentialFailure.reason, "Unable to load your dashboard."));
    } else if (anyFailure) {
      setError("Some details could not be loaded. Please refresh the page to try again.");
    } else {
      setError("");
    }

    if (profileResult.status === "fulfilled") setProfile(profileResult.value);
    if (appointmentResult.status === "fulfilled") setAppointments(asList(appointmentResult.value));
    if (sessionResult.status === "fulfilled") setSessions(asList(sessionResult.value));
    if (doctorResult.status === "fulfilled") setDoctors(asList(doctorResult.value));
    if (notificationResult.status === "fulfilled") setNotifications(asList(notificationResult.value));

    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Join each appointment with its session and doctor. Maps keep this linear for long lists.
  const records = useMemo(() => {
    const sessionById = indexById(sessions);
    const doctorById = indexById(doctors);

    return appointments
      .map((appointment) => {
        const session = sessionById.get(String(appointment.sessionId)) ?? null;
        const doctor = session ? doctorById.get(String(session.doctorId)) ?? null : null;

        return { appointment, session, doctor };
      })
      .sort(byAppointmentTime);
  }, [appointments, sessions, doctors]);

  // Active appointments that haven't started yet, earliest first.
  const upcoming = useMemo(() => {
    const now = Date.now();

    return records.filter((record) => {
      if (!ACTIVE_APPOINTMENT_STATUSES.includes(record.appointment.appointmentStatus)) {
        return false;
      }

      const timestamp = new Date(appointmentTime(record)).getTime();
      return !(Number.isFinite(timestamp) && timestamp < now);
    });
  }, [records]);

  const completedCount = appointments.filter((a) => a.appointmentStatus === "COMPLETED").length;
  const cancelledCount = appointments.filter((a) => a.appointmentStatus === "CANCELLED").length;
  const unreadCount = notifications.filter((item) => !item.read).length;

  const next = upcoming[0];
  const timeZone = profile?.timeZone || "UTC";

  async function cancelAppointment(id) {
    if (cancelBusy) return;

    const confirmed = window.confirm("Are you sure you want to cancel this appointment?");
    if (!confirmed) return;

    setCancelBusy(true);
    setError("");

    try {
      await apiFetch(`/appointments/${id}/cancel`, { method: "PATCH" });
      await loadDashboard();
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to cancel this appointment."));
    } finally {
      setCancelBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-6xl">
      {/* Header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">
            Patient portal
          </p>

          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-900">
            Welcome back{profile?.fullName ? `, ${profile.fullName}` : ""}
          </h1>

          <p className="mt-1 text-slate-600">
            Your appointments, queue position and care updates in one place.
          </p>
        </div>

        <Link
          href="/patient/appointments/book_appointment"
          className={`rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 ${FOCUS}`}
        >
          Book appointment
        </Link>
      </header>

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div role="status" className={`${CARD} text-slate-600`}>
          Loading your dashboard…
        </div>
      ) : (
        <>
          {/* Statistics */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Upcoming appointments"
              value={upcoming.length}
              href="/patient/appointments/appointments_history"
              linkText="View bookings"
            />
            <StatCard
              label="Completed visits"
              value={completedCount}
              href="/patient/feedback"
              linkText="Leave feedback"
            />
            <StatCard
              label="Cancelled appointments"
              value={cancelledCount}
              href="/patient/appointments/appointments_history"
              linkText="View history"
            />
            <StatCard
              label="Unread updates"
              value={unreadCount}
              href="/patient/feedback"
              linkText="View alerts"
            />
          </div>

          {/* Next appointment */}
          <section className={`mt-6 ${CARD} p-6`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-brand-900">Next appointment</h2>
                <p className="mt-1 text-slate-600">Details from your saved booking.</p>
              </div>

              {next && (
                <Link
                  href={`/patient/queue?appointmentId=${next.appointment.id}`}
                  className={`rounded-xl border border-brand-200 bg-surface px-4 py-2 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 ${FOCUS}`}
                >
                  Track queue
                </Link>
              )}
            </div>

            {!next ? (
              <div className="mt-5 rounded-xl bg-page p-5 text-slate-600">
                You have no upcoming appointments.{" "}
                <Link
                  href="/patient/appointments/book_appointment"
                  className="rounded font-semibold text-brand-600 hover:text-brand-800 hover:underline"
                >
                  Book one now.
                </Link>
              </div>
            ) : (
              <div className="mt-5 rounded-xl bg-page p-5">
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-brand-600">
                      {next.doctor?.specialisationName || "Consultation"}
                    </p>

                    <h3 className="mt-1 text-xl font-bold text-brand-900">
                      {next.doctor?.fullName || "Doctor"}
                    </h3>

                    <p className="mt-2 text-slate-700">
                      {next.session
                        ? formatSessionRange(next.session, timeZone)
                        : "Session details unavailable"}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-2xl font-extrabold text-brand-600">
                      #{next.appointment.appointmentNumber}
                    </p>

                    <p className="text-sm text-slate-600">
                      {readableStatus(next.appointment.appointmentStatus)}
                      {" · "}
                      {readableStatus(next.appointment.paymentStatus)}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-sm text-slate-600">
                  Estimated time:{" "}
                  {next.appointment.estimatedAt
                    ? formatPatientDate(
                        next.appointment.estimatedAt,
                        { dateStyle: "medium", timeStyle: "short" },
                        timeZone
                      )
                    : "Not available"}
                </p>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap gap-3">
                  {next.appointment.paymentStatus === "PENDING" &&
                    next.appointment.appointmentStatus === "BOOKED" && (
                      <button
                        type="button"
                        disabled={cancelBusy}
                        onClick={() => cancelAppointment(next.appointment.id)}
                        className={`rounded-xl border border-rose-200 bg-surface px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
                      >
                        {cancelBusy ? "Cancelling…" : "Cancel appointment"}
                      </button>
                    )}

                  {next.appointment.paymentStatus !== "PENDING" &&
                    next.appointment.appointmentStatus === "BOOKED" && (
                      <p className="rounded-xl bg-brand-50 px-4 py-2 text-sm text-brand-800">
                        Paid appointments need staff to handle cancellation and any refund.
                      </p>
                    )}

                  {next.session?.sessionType === "ONLINE" && (
                    <Link
                      href={`/patient/online_consult?appointmentId=${next.appointment.id}`}
                      className={`rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 ${FOCUS}`}
                    >
                      Open online consultation
                    </Link>
                  )}
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}