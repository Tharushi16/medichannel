"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { formatPatientDate, formatSessionRange, readableStatus } from "../../../../../lib/patient";

/** Reads the persisted appointment and related public records for the receipt. */
function ReceiptContent() {
  const params = useSearchParams();
  const appointmentId = params.get("appointmentId");
  const [data, setData] = useState(null);
  const [timeZone, setTimeZone] = useState("UTC");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!appointmentId) { setError("No appointment was supplied."); return undefined; }
    let active = true;
    Promise.all([apiFetch(`/appointments/${appointmentId}`), apiFetch("/sessions"), apiFetch("/doctors/public"), apiFetch("/patients/me")])
      .then(([appointment, sessions, doctors, patient]) => { if (!active) return; const session = (sessions || []).find((item) => item.id === appointment.sessionId); const doctor = (doctors || []).find((item) => item.id === session?.doctorId); setTimeZone(patient.timeZone || "UTC"); setData({ appointment, session, doctor }); })
      .catch((requestError) => active && setError(userApiError(requestError)));
    return () => { active = false; };
  }, [appointmentId]);

  if (error) return <section className="mx-auto max-w-3xl"><div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700">{error}</div></section>;
  if (!data) return <section className="mx-auto max-w-3xl"><div className="rounded-2xl border bg-white p-8">Loading confirmation...</div></section>;
  const { appointment, session, doctor } = data;
  return <section className="mx-auto max-w-3xl"><div className="rounded-2xl border bg-white p-6 shadow-sm"><div className="border-b pb-5"><p className="text-sm font-semibold uppercase tracking-widest text-teal-700">Booking confirmed</p><h2 className="mt-2 text-3xl font-semibold">Your appointment is reserved</h2><p className="mt-2 text-slate-500">This confirmation is loaded from the saved appointment record.</p></div><div className="mt-6 grid gap-4 sm:grid-cols-3"><div className="rounded-xl bg-teal-50 p-4"><p className="text-xs font-semibold uppercase text-teal-700">Appointment number</p><p className="mt-2 text-3xl font-bold text-teal-800">#{appointment.appointmentNumber}</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold uppercase text-slate-500">Booking reference</p><p className="mt-2 text-xl font-bold">APT-{appointment.id}</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold uppercase text-slate-500">Payment</p><p className="mt-2 font-bold">{readableStatus(appointment.paymentStatus)}</p></div></div><dl className="mt-6 divide-y"><div className="flex justify-between gap-4 py-3"><dt className="text-slate-500">Doctor</dt><dd className="text-right font-semibold">{doctor?.fullName || "—"}</dd></div><div className="flex justify-between gap-4 py-3"><dt className="text-slate-500">Specialisation</dt><dd className="text-right">{doctor?.specialisationName || "—"}</dd></div><div className="flex justify-between gap-4 py-3"><dt className="text-slate-500">Session</dt><dd className="text-right">{formatSessionRange(session, timeZone)}</dd></div><div className="flex justify-between gap-4 py-3"><dt className="text-slate-500">Estimated time</dt><dd className="text-right">{formatPatientDate(appointment.estimatedAt, { dateStyle: "medium", timeStyle: "short" }, timeZone)}</dd></div><div className="flex justify-between gap-4 py-3"><dt className="text-slate-500">Status</dt><dd className="text-right">{readableStatus(appointment.appointmentStatus)}</dd></div></dl><div className="mt-6 flex flex-wrap gap-3"><Link href="/patient/dashboard" className="rounded-lg bg-teal-700 px-4 py-3 font-semibold text-white">View dashboard</Link><Link href="/patient/appointments/appointments_history" className="rounded-lg border px-4 py-3 font-semibold">View history</Link></div></div></section>;
}

export default function ReceiptPage() {
  return <Suspense fallback={<section className="mx-auto max-w-3xl"><div className="rounded-2xl border bg-white p-8">Loading confirmation...</div></section>}><ReceiptContent /></Suspense>;
}
