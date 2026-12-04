"use client";

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePatientTimeZone } from "../../../../../../components/layout/PatientShell";
import { apiFetch, userApiError } from "../../../../../../lib/api";
import {
  formatPatientDate,
  formatSessionRange,
  readableStatus,
  decoratePatientAppointment,
} from "../../../../../../lib/patient";

const FILTERS = ["ALL", "UPCOMING", "COMPLETED", "CANCELLED"];

function PrescriptionList({ prescriptions, legacyPrescription }) {
  if (prescriptions?.length) {
    return <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-600">{prescriptions.map((item, index) => <li key={`${item.name}-${index}`}><span className="font-semibold">{item.name}</span> — {item.dosage}, {item.frequency}, {item.duration}</li>)}</ul>;
  }
  return <span>{legacyPrescription || "Not recorded"}</span>;
}

/** Loads the patient's persisted appointment history and decorates it with public session details. */
export default function AppointmentsHistoryPage() {
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState(null);
  const timeZone = usePatientTimeZone();

  /** Refreshes the appointment list after initial load and after a cancellation. */
  async function loadHistory() {
    setError("");
    try {
      const [items, allSessions, publicDoctors] = await Promise.all([
        apiFetch("/appointments/mine"),
        apiFetch("/sessions"),
        apiFetch("/doctors/public")
      ]);
      setAppointments(items);
      setSessions(allSessions);
      setDoctors(publicDoctors);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load your appointments."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadHistory(); }, []);

  const rows = useMemo(() => appointments.map((item) => decoratePatientAppointment(item, sessions, doctors)), [appointments, sessions, doctors]);
  const visibleRows = rows.filter((item) => filter === "ALL" || (filter === "UPCOMING" ? ["BOOKED", "ARRIVED", "IN_CONSULTATION"].includes(item.appointmentStatus) : item.appointmentStatus === filter));

  /** Cancels only the selected unpaid appointment through the backend rule checks. */
  async function cancelAppointment(id) {
    setBusyId(id);
    setError("");
    try {
      await apiFetch(`/appointments/${id}/cancel`, { method: "PATCH" });
      await loadHistory();
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to cancel this appointment."));
    } finally {
      setBusyId(null);
    }
  }

  /** Opens a completed consultation record through the patient ownership-protected endpoint. */
  async function openSummary(appointmentId) {
    setError("");
    try {
      setSummary(await apiFetch(`/consultations/appointment/${appointmentId}`));
    } catch (requestError) {
      setError(userApiError(requestError, "The consultation summary is not available yet."));
    }
  }

  return <section className="mx-auto max-w-6xl"><header className="mb-6"><p className="text-sm font-semibold uppercase tracking-widest text-teal-700">MediChannel / Patient</p><h1 className="mt-2 text-3xl font-semibold">Appointments &amp; history</h1><p className="mt-1 text-slate-500">Your appointments are loaded directly from the MediChannel database.</p></header>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <div className="mb-5 flex flex-wrap gap-2">{FILTERS.map((value) => <button key={value} type="button" onClick={() => setFilter(value)} className={`rounded-lg px-3 py-2 text-sm ${filter === value ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-700"}`}>{value === "ALL" ? "All" : value.replace("_", " ")}</button>)}</div>
      {loading && <p className="text-slate-500">Loading appointments...</p>}
      {!loading && visibleRows.length === 0 && <p className="rounded-lg bg-slate-50 p-4 text-slate-600">No appointments found for this filter.</p>}
      <div className="space-y-4">{visibleRows.map((item) => <article key={item.id} className="rounded-xl border border-slate-200 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{item.doctor?.fullName || `Doctor #${item.session?.doctorId || "—"}`}</h2><p className="text-sm text-slate-500">{item.doctor?.specialisationName || ""} · Appointment #{item.appointmentNumber}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{readableStatus(item.appointmentStatus)}</span></div>
        <p className="mt-3 text-sm text-slate-600">{item.session ? `${formatSessionRange(item.session, timeZone)} · ${item.session.sessionType}` : "Session details unavailable"}</p>
        <p className="mt-1 text-sm text-slate-500">Estimated time: {formatPatientDate(item.estimatedAt, { dateStyle: "medium", timeStyle: "short" }, timeZone)} · Payment: {readableStatus(item.paymentStatus)}</p>
        <div className="mt-4 flex flex-wrap gap-2">{item.appointmentStatus === "BOOKED" && item.paymentStatus === "PENDING" && <button type="button" onClick={() => cancelAppointment(item.id)} disabled={busyId === item.id} className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50">{busyId === item.id ? "Cancelling..." : "Cancel appointment"}</button>}{item.appointmentStatus === "BOOKED" && item.paymentStatus !== "PENDING" && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Paid appointments require staff cancellation/refund handling.</p>}{item.appointmentStatus === "COMPLETED" && <button type="button" onClick={() => openSummary(item.id)} className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-white">View consultation summary</button>}{item.session?.sessionType === "ONLINE" && ["BOOKED", "ARRIVED", "IN_CONSULTATION"].includes(item.appointmentStatus) && <Link href={`/patient/online_consult?appointmentId=${item.id}`} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white">Open online consultation</Link>}</div>
      </article>)}</div>
    </section>
    {summary && <section className="mt-5 rounded-2xl border border-teal-200 bg-teal-50 p-5"><div className="flex justify-between gap-3"><h2 className="text-lg font-semibold">Consultation summary</h2><button type="button" onClick={() => setSummary(null)} className="text-sm text-teal-800">Close</button></div><dl className="mt-4 grid gap-4 md:grid-cols-2">{[["Diagnosis", summary.diagnosisSummary], ["Advice", summary.advice], ["Consultation notes", summary.consultationNotes]].map(([label, value]) => <div key={label}><dt className="text-sm font-semibold text-slate-700">{label}</dt><dd className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{value || "Not recorded"}</dd></div>)}<div><dt className="text-sm font-semibold text-slate-700">Prescriptions</dt><dd><PrescriptionList prescriptions={summary.prescriptions} legacyPrescription={summary.prescription} /></dd></div></dl></section>}
  </section>;
}
