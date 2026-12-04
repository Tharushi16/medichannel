
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, userApiError } from "../../../../../lib/api";
import {
  formatPatientDate,
  formatSessionRange,
  readableStatus,
} from "../../../../../lib/patient";

const ACTIVE_APPOINTMENT_STATUSES = [
  "BOOKED",
  "ARRIVED",
  "IN_CONSULTATION",
];

const CARD =
  "rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2";

const TEXT_LINK =
  `rounded text-sm font-semibold text-brand-600 hover:text-brand-800 hover:underline ${FOCUS}`;

function asList(value) {
  return Array.isArray(value) ? value : [];
}

function indexById(list) {
  return new Map(list.map((item) => [String(item.id), item]));
}

function appointmentTime({ appointment, session }) {
  return (
    session?.startAt ||
    appointment.estimatedAt ||
    session?.sessionDate ||
    ""
  );
}

function byAppointmentTime(left, right) {
  return String(appointmentTime(left)).localeCompare(
    String(appointmentTime(right))
  );
}

function StatCard({ label, value, href, linkText }) {
  return (
    <article className={CARD}>
      <p className="text-sm text-slate-600">{label}</p>

      <p className="mt-2 text-3xl font-extrabold text-brand-900">
        {value}
      </p>

      <Link href={href} className={`mt-3 inline-block ${TEXT_LINK}`}>
        {linkText}
      </Link>
    </article>
  );
}

function NotificationItem({ notification, onRead, busy }) {
  return (
    <article
      className={`rounded-xl border p-4 ${
        notification.read
          ? "border-slate-200 bg-white"
          : "border-brand-200 bg-brand-50"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold text-brand-900">
              {notification.title || "Notification"}
            </h3>

            {!notification.read && (
              <span className="rounded-full bg-brand-600 px-2 py-1 text-xs font-semibold text-white">
                New
              </span>
            )}
          </div>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            {notification.message || "You have a new update."}
          </p>

          {notification.createdAt && (
            <p className="mt-2 text-xs text-slate-500">
              {formatPatientDate(
                notification.createdAt,
                { dateStyle: "medium", timeStyle: "short" },
                "Asia/Colombo"
              )}
            </p>
          )}
        </div>

        {!notification.read && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onRead(notification.id)}
            className={`rounded-lg border border-brand-200 bg-white px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50 ${FOCUS}`}
          >
            {busy ? "Updating..." : "Mark as read"}
          </button>
        )}
      </div>
    </article>
  );
}

export default function PatientDashboardPage() {
  const [profile, setProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelBusy, setCancelBusy] = useState(false);
  const [notificationBusy, setNotificationBusy] = useState(null);

  const loadDashboard = useCallback(async () => {
    const [
      profileResult,
      appointmentResult,
      sessionResult,
      doctorResult,
      notificationResult,
    ] = await Promise.allSettled([
      apiFetch("/patients/me"),
      apiFetch("/appointments/mine"),
      apiFetch("/sessions"),
      apiFetch("/doctors/public"),
      apiFetch("/notifications/mine"),
    ]);

    const essentialFailure = [
      profileResult,
      appointmentResult,
    ].find((result) => result.status === "rejected");

    const anyFailure = [
      profileResult,
      appointmentResult,
      sessionResult,
      doctorResult,
      notificationResult,
    ].some((result) => result.status === "rejected");

    if (essentialFailure) {
      setError(
        userApiError(
          essentialFailure.reason,
          "Unable to load your dashboard."
        )
      );
    } else if (anyFailure) {
      setError(
        "Some dashboard details could not be loaded. Please refresh the page."
      );
    } else {
      setError("");
    }

    if (profileResult.status === "fulfilled") {
      setProfile(profileResult.value);
    }

    if (appointmentResult.status === "fulfilled") {
      setAppointments(asList(appointmentResult.value));
    }

    if (sessionResult.status === "fulfilled") {
      setSessions(asList(sessionResult.value));
    }

    if (doctorResult.status === "fulfilled") {
      setDoctors(asList(doctorResult.value));
    }

    if (notificationResult.status === "fulfilled") {
      setNotifications(asList(notificationResult.value));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const records = useMemo(() => {
    const sessionById = indexById(sessions);
    const doctorById = indexById(doctors);

    return appointments
      .map((appointment) => {
        const session =
          sessionById.get(String(appointment.sessionId)) ?? null;

        const doctor = session
          ? doctorById.get(String(session.doctorId)) ?? null
          : null;

        return {
          appointment,
          session,
          doctor,
        };
      })
      .sort(byAppointmentTime);
  }, [appointments, sessions, doctors]);

  const upcoming = useMemo(() => {
    const now = Date.now();

    return records.filter((record) => {
      if (
        !ACTIVE_APPOINTMENT_STATUSES.includes(
          record.appointment.appointmentStatus
        )
      ) {
        return false;
      }

      const timestamp = new Date(
        appointmentTime(record)
      ).getTime();

      return !(
        Number.isFinite(timestamp) && timestamp < now
      );
    });
  }, [records]);

  const completedCount = appointments.filter(
    (item) => item.appointmentStatus === "COMPLETED"
  ).length;

  const cancelledCount = appointments.filter(
    (item) => item.appointmentStatus === "CANCELLED"
  ).length;

  const unreadCount = notifications.filter(
    (item) => !item.read
  ).length;

  const next = upcoming[0];

  // Assignment timezone: Asia/Colombo.
  const timeZone = profile?.timeZone || "Asia/Colombo";

  async function cancelAppointment(id) {
    if (cancelBusy) return;

    const confirmed = window.confirm(
      "Are you sure you want to cancel this appointment?"
    );

    if (!confirmed) return;

    setCancelBusy(true);
    setError("");

    try {
      await apiFetch(`/appointments/${id}/cancel`, {
        method: "PATCH",
      });

      await loadDashboard();
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to cancel this appointment."
        )
      );
    } finally {
      setCancelBusy(false);
    }
  }

  async function markNotificationRead(id) {
    if (notificationBusy !== null) return;

    setNotificationBusy(id);
    setError("");

    try {
      const updated = await apiFetch(
        `/notifications/${id}/read`,
        { method: "PATCH" }
      );

      setNotifications((previous) =>
        previous.map((item) =>
          String(item.id) === String(id)
            ? { ...item, ...updated, read: true }
            : item
        )
      );
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to update this notification."
        )
      );
    } finally {
      setNotificationBusy(null);
    }
  }

  return (
    <section className="mx-auto max-w-6xl">

      {/* Dashboard Header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">
            Patient portal
          </p>

          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-900">
            Welcome back
            {profile?.fullName
              ? `, ${profile.fullName}`
              : ""}
          </h1>

          <p className="mt-1 text-slate-600">
            Your appointments, queue position and care updates
            in one place.
          </p>
        </div>

        <Link
          href="/patient/appointments/book_appointment"
          className={`rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 ${FOCUS}`}
        >
          + Book appointment
        </Link>
      </header>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div
          role="status"
          className={`${CARD} text-slate-600`}
        >
          Loading your dashboard...
        </div>
      ) : (
        <>

          {/* Statistics */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            <StatCard
              label="Upcoming appointments"
              value={upcoming.length}
              href="/patient/appointments/appointments_history"
              linkText="View bookings →"
            />

            <StatCard
              label="Completed visits"
              value={completedCount}
              href="/patient/feedback"
              linkText="Leave feedback →"
            />

            <StatCard
              label="Cancelled appointments"
              value={cancelledCount}
              href="/patient/appointments/appointments_history"
              linkText="View history →"
            />

            <StatCard
              label="Unread notifications"
              value={unreadCount}
              href="#notifications"
              linkText="View notifications →"
            />

          </div>

          {/* Next Appointment */}
          <section className={`mt-6 ${CARD} p-6`}>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-brand-900">
                  Next appointment
                </h2>

                <p className="mt-1 text-sm text-slate-600">
                  Details from your saved booking.
                </p>
              </div>

              {next && (
                <Link
                  href={`/patient/queue?appointmentId=${next.appointment.id}`}
                  className={`rounded-xl border border-brand-200 bg-surface px-4 py-2 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 ${FOCUS}`}
                >
                  Track queue →
                </Link>
              )}
            </div>

            {!next ? (
              <div className="mt-5 rounded-xl bg-page p-5 text-slate-600">
                You have no upcoming appointments.

                {" "}

                <Link
                  href="/patient/appointments/book_appointment"
                  className="font-semibold text-brand-600 hover:text-brand-800 hover:underline"
                >
                  Book one now.
                </Link>
              </div>
            ) : (
              <div className="mt-5 rounded-xl bg-page p-5">

                <div className="flex flex-wrap justify-between gap-4">

                  <div>
                    <p className="text-sm font-semibold text-brand-600">
                      {next.doctor?.specialisationName ||
                        "Consultation"}
                    </p>

                    <h3 className="mt-1 text-xl font-bold text-brand-900">
                      {next.doctor?.fullName || "Doctor"}
                    </h3>

                    <p className="mt-2 text-slate-700">
                      {next.session
                        ? formatSessionRange(
                            next.session,
                            timeZone
                          )
                        : "Session details unavailable"}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-2xl font-extrabold text-brand-600">
                      #{next.appointment.appointmentNumber}
                    </p>

                    <p className="text-sm text-slate-600">
                      {readableStatus(
                        next.appointment.appointmentStatus
                      )}
                      {" · "}
                      {readableStatus(
                        next.appointment.paymentStatus
                      )}
                    </p>
                  </div>

                </div>

                <p className="mt-3 text-sm text-slate-600">
                  Estimated time:{" "}
                  {next.appointment.estimatedAt
                    ? formatPatientDate(
                        next.appointment.estimatedAt,
                        {
                          dateStyle: "medium",
                          timeStyle: "short",
                        },
                        timeZone
                      )
                    : "Not available"}
                </p>

                {/* Appointment Actions */}
                <div className="mt-4 flex flex-wrap gap-3">

                  {next.appointment.paymentStatus === "PENDING" &&
                    next.appointment.appointmentStatus === "BOOKED" && (
                      <button
                        type="button"
                        disabled={cancelBusy}
                        onClick={() =>
                          cancelAppointment(next.appointment.id)
                        }
                        className={`rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
                      >
                        {cancelBusy
                          ? "Cancelling..."
                          : "Cancel appointment"}
                      </button>
                    )}

                  {next.appointment.paymentStatus !== "PENDING" &&
                    next.appointment.appointmentStatus === "BOOKED" && (
                      <p className="rounded-xl bg-brand-50 px-4 py-2 text-sm text-brand-800">
                        Paid appointments need staff to handle
                        cancellation and any refund.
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

          {/* Notifications */}
          <section
            id="notifications"
            className={`mt-6 ${CARD} p-6`}
          >

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-brand-900">
                  Notifications
                </h2>

                <p className="mt-1 text-sm text-slate-600">
                  Important updates about your appointments.
                </p>
              </div>

              <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">
                {unreadCount} unread
              </span>
            </div>

            {notifications.length === 0 ? (
              <div className="rounded-xl bg-page p-6 text-center">
                <div className="text-3xl">🔔</div>

                <p className="mt-3 font-semibold text-brand-900">
                  No notifications yet
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Your appointment updates will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {notifications.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onRead={markNotificationRead}
                    busy={
                      String(notificationBusy) ===
                      String(notification.id)
                    }
                  />
                ))}
              </div>
            )}

          </section>

        </>
      )}
    </section>
  );
}
