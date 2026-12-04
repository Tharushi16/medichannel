
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiFetch, userApiError } from "../../../../../../lib/api";
import {
  formatPatientDate,
  formatSessionRange,
  readableStatus,
} from "../../../../../../lib/patient";

/** Reads the persisted appointment and related public records for the receipt. */
function ReceiptContent() {
  const params = useSearchParams();
  const appointmentId = params.get("appointmentId");

  const [data, setData] = useState(null);
  const [timeZone, setTimeZone] = useState("UTC");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!appointmentId) {
      setError("No appointment was supplied.");
      setLoading(false);
      return;
    }

    let active = true;

    async function loadReceipt() {
      setLoading(true);
      setError("");

      try {
        const [appointment, sessions, doctors, patient] =
          await Promise.all([
            apiFetch(`/appointments/${appointmentId}`),
            apiFetch("/sessions"),
            apiFetch("/doctors/public"),
            apiFetch("/patients/me"),
          ]);

        if (!active) return;

        const session = (sessions || []).find(
          (item) => String(item.id) === String(appointment.sessionId)
        );

        const doctor = (doctors || []).find(
          (item) => String(item.id) === String(session?.doctorId)
        );

        setTimeZone(patient?.timeZone || "UTC");

        setData({
          appointment,
          session,
          doctor,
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
        if (active) setLoading(false);
      }
    }

    loadReceipt();

    return () => {
      active = false;
    };
  }, [appointmentId]);

  if (loading) {
    return (
      <section className="mx-auto max-w-3xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-500 shadow-sm">
          Loading confirmation...
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mx-auto max-w-3xl">
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700"
        >
          {error}

          <div className="mt-4">
            <Link
              href="/patient/dashboard"
              className="font-semibold underline"
            >
              Back to dashboard
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (!data) return null;

  const { appointment, session, doctor } = data;

  return (
    <section className="mx-auto max-w-3xl">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {/* Header */}
        <div className="border-b border-slate-200 pb-5">
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
            Booking confirmation
          </p>

          <h1 className="mt-2 text-3xl font-semibold text-slate-900">
            Your appointment is reserved
          </h1>

          <p className="mt-2 text-slate-500">
            Your confirmation details are loaded from your saved appointment.
          </p>
        </div>

        {/* Booking summary */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-teal-50 p-4">
            <p className="text-xs font-semibold uppercase text-teal-700">
              Appointment number
            </p>

            <p className="mt-2 text-3xl font-bold text-teal-800">
              #{appointment.appointmentNumber ?? "—"}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Booking reference
            </p>

            <p className="mt-2 text-xl font-bold text-slate-800">
              APT-{appointment.id}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Payment
            </p>

            <p className="mt-2 font-bold text-slate-800">
              {readableStatus(appointment.paymentStatus)}
            </p>
          </div>
        </div>

        {/* Appointment details */}
        <dl className="mt-6 divide-y divide-slate-100">
          <div className="flex flex-wrap justify-between gap-2 py-4">
            <dt className="text-slate-500">Doctor</dt>
            <dd className="text-right font-semibold text-slate-900">
              {doctor?.fullName || "Not available"}
            </dd>
          </div>

          <div className="flex flex-wrap justify-between gap-2 py-4">
            <dt className="text-slate-500">Specialisation</dt>
            <dd className="text-right text-slate-900">
              {doctor?.specialisationName || "Not available"}
            </dd>
          </div>

          <div className="flex flex-wrap justify-between gap-2 py-4">
            <dt className="text-slate-500">Session</dt>
            <dd className="text-right text-slate-900">
              {session
                ? formatSessionRange(session, timeZone)
                : "Session details unavailable"}
            </dd>
          </div>

          <div className="flex flex-wrap justify-between gap-2 py-4">
            <dt className="text-slate-500">Estimated time</dt>
            <dd className="text-right text-slate-900">
              {appointment.estimatedAt
                ? formatPatientDate(
                    appointment.estimatedAt,
                    { dateStyle: "medium", timeStyle: "short" },
                    timeZone
                  )
                : "Not available"}
            </dd>
          </div>

          <div className="flex flex-wrap justify-between gap-2 py-4">
            <dt className="text-slate-500">Appointment status</dt>
            <dd className="text-right font-semibold text-slate-900">
              {readableStatus(appointment.appointmentStatus)}
            </dd>
          </div>
        </dl>

        {/* Navigation */}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/patient/dashboard"
            className="rounded-lg bg-teal-700 px-4 py-3 font-semibold text-white transition hover:bg-teal-800"
          >
            View dashboard
          </Link>

          <Link
            href="/patient/appointments/appointments_history"
            className="rounded-lg border border-slate-200 px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            View history
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Suspense is required for the page using useSearchParams. */
export default function ReceiptPage() {
  return (
    <Suspense
      fallback={
        <section className="mx-auto max-w-3xl">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-500">
            Loading confirmation...
          </div>
        </section>
      }
    >
      <ReceiptContent />
    </Suspense>
  );
}
