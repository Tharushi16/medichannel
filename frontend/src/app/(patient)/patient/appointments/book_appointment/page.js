"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { formatSessionRange, readableStatus } from "../../../../../lib/patient";

/** Loads the public doctor catalogue and session schedule used by booking. */
export default function BookAppointmentPage() {
  const router = useRouter();
  const [doctors, setDoctors] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [search, setSearch] = useState("");
  const [specialisation, setSpecialisation] = useState("");
  const [date, setDate] = useState("");
  const [sessionType, setSessionType] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("");
  const [timeZone, setTimeZone] = useState("UTC");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([apiFetch("/doctors/public"), apiFetch("/sessions"), apiFetch("/patients/me")])
      .then(([doctorData, sessionData, patient]) => {
        if (!active) return;
        setDoctors(Array.isArray(doctorData) ? doctorData : []);
        setSessions(Array.isArray(sessionData) ? sessionData : []);
        setTimeZone(patient.timeZone || "UTC");
        if (typeof window !== "undefined") setDoctorFilter(new URLSearchParams(window.location.search).get("doctorId") || "");
      })
      .catch((requestError) => active && setError(userApiError(requestError)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const specialisations = useMemo(() => [...new Map(doctors.map((doctor) => [doctor.specialisationId, doctor.specialisationName])).entries()]
    .filter(([id, name]) => id && name).map(([id, name]) => ({ id, name })), [doctors]);
  const doctorById = useMemo(() => new Map(doctors.map((doctor) => [doctor.id, doctor])), [doctors]);
  const available = useMemo(() => sessions
    .filter((session) => ["SCHEDULED", "OPEN", "IN_PROGRESS"].includes(session.status))
    .filter((session) => !date || session.sessionDate === date)
    .filter((session) => !sessionType || session.sessionType === sessionType)
    .map((session) => ({ ...session, doctor: doctorById.get(session.doctorId) }))
    .filter(({ doctor }) => doctor)
    .filter(({ doctor }) => !doctorFilter || String(doctor.id) === doctorFilter)
    .filter(({ doctor }) => !specialisation || String(doctor.specialisationId) === specialisation)
    .filter(({ doctor }) => !search || `${doctor.fullName} ${doctor.specialisationName}`.toLowerCase().includes(search.toLowerCase()))
    .sort((left, right) => String(left.startAt || left.sessionDate).localeCompare(String(right.startAt || right.sessionDate))),
    [sessions, doctorById, date, sessionType, specialisation, search, doctorFilter]);

  return <section className="mx-auto max-w-6xl"><div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-widest text-teal-700">Patient booking</p><h2 className="mt-2 text-3xl font-semibold">Find a doctor and session</h2><p className="mt-1 text-slate-500">Choose an available hospital or online session from the live schedule.</p></div><button type="button" onClick={() => router.push("/patient/dashboard")} className="rounded-lg bg-slate-800 px-4 py-2 font-semibold text-white">Back to dashboard</button></div><div className="mb-6 grid gap-3 rounded-2xl border bg-white p-4 shadow-sm md:grid-cols-4"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search doctor" className="rounded-lg border px-3 py-2" aria-label="Search doctor" /><select value={specialisation} onChange={(event) => setSpecialisation(event.target.value)} className="rounded-lg border px-3 py-2" aria-label="Filter by specialisation"><option value="">All specialisations</option>{specialisations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="rounded-lg border px-3 py-2" aria-label="Filter by date" /><select value={sessionType} onChange={(event) => setSessionType(event.target.value)} className="rounded-lg border px-3 py-2" aria-label="Filter by session type"><option value="">All session types</option><option value="PHYSICAL">Physical</option><option value="ONLINE">Online</option></select></div>{error && <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div>}{loading ? <div className="rounded-2xl border bg-white p-8 text-slate-500">Loading live sessions...</div> : available.length === 0 ? <div className="rounded-2xl border bg-white p-8 text-slate-600">No available sessions match your filters.</div> : <div className="grid gap-4 md:grid-cols-2">{available.map((session) => { const remaining = Math.max(0, (session.maxPatients || 0) - ((session.nextAppointmentNumber || 1) - 1)); return <article key={session.id} className="rounded-2xl border bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-semibold text-teal-700">{session.doctor.specialisationName}</p><h3 className="mt-1 text-xl font-semibold">{session.doctor.fullName}</h3></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{readableStatus(session.sessionType)}</span></div><p className="mt-4 text-slate-600">{formatSessionRange(session, timeZone)}</p><p className="mt-1 text-sm text-slate-500">{remaining} appointment slot{remaining === 1 ? "" : "s"} remaining · LKR {Number(session.consultationFee || session.doctor.consultationFee || 0).toLocaleString()}</p><button type="button" disabled={remaining === 0} onClick={() => router.push(`/patient/appointments/session_mode?sessionId=${session.id}`)} className="mt-5 w-full rounded-lg bg-teal-700 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">Select session</button></article>; })}</div>}</section>;
}
