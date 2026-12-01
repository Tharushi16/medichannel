"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiFetch, userApiError } from "../../../../lib/api";
import { connectRealtime } from "../../../../lib/realtime";
import { formatPatientDate, formatSessionRange, readableStatus } from "../../../../lib/patient";

/** Reads the selected patient's queue from the API and listens for server broadcasts. */
function QueueContent() {
  const params = useSearchParams();
  const requestedAppointmentId = params.get("appointmentId");
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [queue, setQueue] = useState([]);
  const [selected, setSelected] = useState(null);
  const [timeZone, setTimeZone] = useState("UTC");
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const activeAppointments = useMemo(() => appointments.filter((item) => ["BOOKED", "ARRIVED", "IN_CONSULTATION"].includes(item.appointmentStatus)), [appointments]);
  const load = useCallback(async () => {
    try {
      const [patient, appointmentData, sessionData, doctorData] = await Promise.all([apiFetch("/patients/me"), apiFetch("/appointments/mine"), apiFetch("/sessions"), apiFetch("/doctors/public")]);
      const usable = (appointmentData || []).filter((item) => ["BOOKED", "ARRIVED", "IN_CONSULTATION"].includes(item.appointmentStatus));
      const chosen = usable.find((item) => String(item.id) === String(requestedAppointmentId)) || usable[0] || null;
      setTimeZone(patient.timeZone || "UTC"); setAppointments(appointmentData || []); setSessions(sessionData || []); setDoctors(doctorData || []); setSelected(chosen); setError("");
      if (chosen) setQueue(await apiFetch(`/queue/sessions/${chosen.sessionId}`)); else setQueue([]);
    } catch (requestError) { setError(userApiError(requestError)); } finally { setLoading(false); }
  }, [requestedAppointmentId]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!selected) return undefined;
    let realtime;
    let active = true;
    connectRealtime({ onStatus: (status) => setConnected(status === "connected") }).then((client) => { if (!active) { client.close(); return; } realtime = client; const unsubscribe = client.subscribe(`/topic/queue/${selected.sessionId}`, (update) => {
      // Queue broadcasts are the server source of truth. Update both the
      // selected appointment and its queue row so status, estimate and the
      // now-serving number never come from simulated browser state.
      setAppointments((current) => current.map((item) => item.id === update.appointmentId ? { ...item, appointmentStatus: update.appointmentStatus, estimatedAt: update.estimatedAt } : item));
      setSelected((current) => current && current.id === update.appointmentId ? { ...current, appointmentStatus: update.appointmentStatus, estimatedAt: update.estimatedAt } : current);
      setQueue((current) => update.appointmentStatus === "CANCELLED" || update.appointmentStatus === "NO_SHOW" ? current.filter((item) => item.appointmentId !== update.appointmentId) : current.map((item) => item.appointmentId === update.appointmentId ? { ...item, ...update } : item));
    }); realtime.unsubscribe = unsubscribe; }).catch(() => setConnected(false));
    return () => { active = false; setConnected(false); if (realtime) { if (realtime.unsubscribe) realtime.unsubscribe(); realtime.close(); } };
  }, [selected]);

  const record = selected ? queue.find((item) => item.appointmentId === selected.id) : null;
  const session = selected ? sessions.find((item) => item.id === selected.sessionId) : null;
  const doctor = doctors.find((item) => item.id === session?.doctorId);
  const currentNumber = record?.nowServingNumber ?? session?.nowServingNumber ?? 0;
  const appointmentNumber = record?.appointmentNumber ?? selected?.appointmentNumber ?? 0;
  const patientsAhead = Math.max(0, appointmentNumber - currentNumber);
  const estimated = record?.estimatedAt || selected?.estimatedAt;

  return <section className="mx-auto max-w-5xl"><div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-widest text-teal-700">Live queue</p><h2 className="mt-2 text-3xl font-semibold">Track your appointment</h2><p className="mt-1 text-slate-500">Queue values come from the persisted session and live server updates.</p></div><button type="button" onClick={load} className="rounded-lg border px-4 py-2 font-semibold">Refresh</button></div>{error && <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div>}{loading ? <div className="rounded-2xl border bg-white p-8">Loading queue...</div> : activeAppointments.length > 1 && <label className="mb-5 block font-semibold">Appointment<select value={selected?.id || ""} onChange={(event) => { const next = activeAppointments.find((item) => String(item.id) === event.target.value); setSelected(next); apiFetch(`/queue/sessions/${next.sessionId}`).then(setQueue).catch((requestError) => setError(userApiError(requestError))); }} className="mt-2 w-full rounded-lg border bg-white p-3 font-normal"><option value="">Choose an appointment</option>{activeAppointments.map((item) => <option key={item.id} value={item.id}>#{item.appointmentNumber} · {readableStatus(item.appointmentStatus)}</option>)}</select></label>}{!selected ? <div className="rounded-2xl border bg-white p-8 text-slate-600">You have no active appointment in a queue. <Link href="/patient/appointments/book_appointment" className="font-semibold text-teal-700">Book an appointment</Link></div> : <div className="rounded-2xl border bg-white p-6 shadow-sm"><div className="flex flex-wrap justify-between gap-4"><div><p className="text-sm font-semibold text-teal-700">{doctor?.specialisationName || "Consultation"}</p><h3 className="text-2xl font-semibold">{doctor?.fullName || "Doctor"}</h3><p className="mt-1 text-slate-600">{formatSessionRange(session, timeZone)}</p></div><span className={`h-fit rounded-full px-3 py-1 text-sm font-semibold ${connected ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{connected ? "Live updates connected" : "Refresh for latest"}</span></div><div className="mt-6 grid gap-4 sm:grid-cols-4"><Metric label="Now serving" value={`#${currentNumber}`} /><Metric label="Your number" value={`#${appointmentNumber}`} /><Metric label="Patients ahead" value={patientsAhead} /><Metric label="Status" value={readableStatus(selected.appointmentStatus)} /></div><div className="mt-6 rounded-xl bg-slate-50 p-4"><p className="font-semibold">Estimated consultation</p><p className="mt-1 text-slate-600">{estimated ? formatPatientDate(estimated, { dateStyle: "medium", timeStyle: "short" }, timeZone) : "The clinic has not assigned an estimated time yet."}</p></div>{appointmentNumber > 0 && currentNumber >= appointmentNumber && <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 font-semibold text-emerald-800">Your appointment number is being called. Please proceed according to the clinic instructions.</div>}</div>}</section>;
}

export default function PatientQueuePage() {
  return <Suspense fallback={<section className="rounded-2xl border bg-white p-8">Loading queue...</section>}><QueueContent /></Suspense>;
}

function Metric({ label, value }) {
  return <div className="rounded-xl bg-slate-50 p-4"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-teal-700">{value}</p></div>;
}
