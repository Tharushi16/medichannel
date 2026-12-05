"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { formatSessionRange, readableStatus } from "../../../../../lib/patient";

/** Shows public sessions from the hospital schedule so navigation never lands on a mock page. */
export default function PublicSessionsPage() {
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [type, setType] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([apiFetch("/sessions"), apiFetch("/doctors/public")])
      .then(([sessionData, doctorData]) => { setSessions(sessionData || []); setDoctors(doctorData || []); })
      .catch((requestError) => setError(userApiError(requestError, "Unable to load sessions.")));
  }, []);

  const rows = useMemo(() => sessions.filter((session) => ["SCHEDULED", "OPEN", "IN_PROGRESS"].includes(session.status)).filter((session) => !type || session.sessionType === type).map((session) => ({ session, doctor: doctors.find((doctor) => doctor.id === session.doctorId) })).filter((row) => row.doctor), [sessions, doctors, type]);

  return <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900"><div className="mx-auto max-w-6xl"><header className="flex flex-wrap items-end justify-between gap-4"><div><Link href="/" className="text-sm font-semibold text-teal-700">← MediChannel home</Link><h1 className="mt-3 text-3xl font-bold">Available sessions</h1><p className="mt-2 text-slate-600">Browse the current physical and online schedule.</p></div><div className="flex gap-2"><Link href="/doctors" className="rounded-lg border bg-white px-4 py-2 font-semibold">Find doctors</Link><Link href="/patient/login" className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">Patient login</Link></div></header><div className="mt-6 flex gap-2"><button type="button" onClick={() => setType("")} className={`rounded-lg px-4 py-2 ${!type ? "bg-teal-700 text-white" : "bg-white"}`}>All</button><button type="button" onClick={() => setType("PHYSICAL")} className={`rounded-lg px-4 py-2 ${type === "PHYSICAL" ? "bg-teal-700 text-white" : "bg-white"}`}>Physical</button><button type="button" onClick={() => setType("ONLINE")} className={`rounded-lg px-4 py-2 ${type === "ONLINE" ? "bg-teal-700 text-white" : "bg-white"}`}>Online</button></div>{error && <p role="alert" className="mt-5 rounded-lg bg-rose-50 p-4 text-rose-700">{error}</p>}{!error && rows.length === 0 ? <p className="mt-6 rounded-2xl bg-white p-6 text-slate-600">No sessions are currently available.</p> : <div className="mt-6 grid gap-4 md:grid-cols-2">{rows.map(({ session, doctor }) => <article key={session.id} className="rounded-2xl border bg-white p-5 shadow-sm"><p className="text-sm font-semibold text-teal-700">{doctor.specialisationName}</p><h2 className="mt-1 text-xl font-semibold">{doctor.fullName}</h2><p className="mt-3 text-slate-600">{formatSessionRange(session)}</p><p className="mt-1 text-sm text-slate-500">{readableStatus(session.sessionType)} · {readableStatus(session.status)} · LKR {Number(session.consultationFee || 0).toLocaleString()}</p><Link href={`/patient/appointments/book_appointment?doctorId=${doctor.id}`} className="mt-4 inline-block rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">Book this doctor</Link></article>)}</div>}</div></main>;
}
