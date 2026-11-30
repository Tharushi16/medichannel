"use client";

import { useEffect, useMemo, useState } from "react";
import PatientShell, { usePatientTimeZone } from "../../../../components/layout/PatientShell";
import { apiFetch, userApiError } from "../../../../lib/api";
import { decoratePatientAppointment, formatPatientDate, formatSessionRange } from "../../../../lib/patient";

/** Tracks the authenticated patient's persisted queue position instead of simulating serving numbers in the browser. */
export default function PatientQueuePage() {
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const timeZone = usePatientTimeZone();

  async function loadQueue() {
    try {
      const [items, allSessions, publicDoctors] = await Promise.all([apiFetch("/appointments/mine"), apiFetch("/sessions"), apiFetch("/doctors/public")]);
      setAppointments(items);
      setSessions(allSessions);
      setDoctors(publicDoctors);
      setError("");
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load the live queue."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQueue();
    // Until the patient-specific STOMP subscription is added, this polls the
    // same persisted source used by the doctor queue controls.
    const timer = setInterval(loadQueue, 5000);
    return () => clearInterval(timer);
  }, []);

  const active = useMemo(() => appointments.map((item) => decoratePatientAppointment(item, sessions, doctors)).filter((item) => ["BOOKED", "ARRIVED", "IN_CONSULTATION"].includes(item.appointmentStatus)).sort((a, b) => String(a.estimatedAt).localeCompare(String(b.estimatedAt)))[0], [appointments, sessions, doctors]);
  const serving = active?.session?.nowServingNumber || 0;
  const ahead = active ? Math.max(0, active.appointmentNumber - serving - (active.appointmentNumber === serving ? 0 : 1)) : 0;

  return <PatientShell title="Live queue tracker" subtitle="Queue information is read from your appointment and session records.">
    {error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {loading ? <p className="text-slate-500">Loading queue...</p> : !active ? <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-slate-600">You do not have an active appointment with a queue right now.</p></section> : <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex flex-wrap justify-between gap-4"><div><p className="text-sm text-slate-500">{active.doctor?.fullName || `Doctor #${active.session.doctorId}`}</p><h2 className="mt-1 text-xl font-semibold">{formatSessionRange(active.session, timeZone)}</h2><p className="mt-1 text-sm text-slate-500">{active.session.sessionType} appointment #{active.id}</p></div><span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700">Database updated</span></div><div className="mt-6 grid gap-4 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-4"><span className="text-sm text-slate-500">Now serving</span><strong className="mt-2 block text-3xl text-teal-700">#{serving || "—"}</strong></div><div className="rounded-xl bg-teal-50 p-4"><span className="text-sm text-slate-500">Your number</span><strong className="mt-2 block text-3xl text-teal-700">#{active.appointmentNumber}</strong></div><div className="rounded-xl bg-slate-50 p-4"><span className="text-sm text-slate-500">Patients before you</span><strong className="mt-2 block text-3xl text-teal-700">{ahead}</strong></div></div><p className="mt-5 text-sm text-slate-600">Estimated consultation: {active.estimatedAt ? formatPatientDate(active.estimatedAt, { dateStyle: "medium", timeStyle: "short" }, timeZone) : "Not available"}. The page refreshes the persisted queue every five seconds.</p></section>}
  </PatientShell>;
}
