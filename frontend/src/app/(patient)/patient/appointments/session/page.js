"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PatientShell, { usePatientTimeZone } from "../../../../../components/layout/PatientShell";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { formatSessionRange } from "../../../../../lib/patient";

/** Provides the session-selection step using persisted sessions for the chosen doctor. */
export default function AppointmentSessionPage() {
  const router = useRouter();
  const [doctorId, setDoctorId] = useState("");
  const [doctor, setDoctor] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [selected, setSelected] = useState("");
  const [error, setError] = useState("");
  const timeZone = usePatientTimeZone();

  useEffect(() => {
    const queryDoctor = typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("doctorId");
    setDoctorId(queryDoctor || "");
    Promise.all([apiFetch("/doctors/public"), apiFetch("/sessions")]).then(([doctors, allSessions]) => {
      setDoctor(doctors.find((item) => String(item.id) === queryDoctor));
      // Keep scheduled-but-not-open sessions out of the booking flow because
      // AppointmentService correctly rejects them until staff opens them.
      setSessions(allSessions.filter((item) => String(item.doctorId) === queryDoctor && item.status === "OPEN"));
    }).catch((requestError) => setError(userApiError(requestError, "Unable to load doctor sessions.")));
  }, []);

  /** Carries the selected real session into the booking page without trusting client-generated doctor data. */
  function continueToBooking() {
    if (!selected) { setError("Select a session first."); return; }
    router.push(`/patient/appointments/book_appointment?sessionId=${selected}&doctorId=${doctorId}`);
  }

  return <PatientShell title="Choose a session" subtitle="Select one of the doctor's currently published sessions.">
    {error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-xl font-semibold">{doctor?.fullName || "Doctor"}</h2><p className="text-sm text-slate-500">{doctor?.specialisationName || ""}</p><div className="mt-5 space-y-3">{sessions.length === 0 ? <p className="rounded-lg bg-slate-50 p-4 text-slate-600">No bookable sessions are available for this doctor.</p> : sessions.map((session) => <label key={session.id} className={`block cursor-pointer rounded-xl border p-4 ${String(session.id) === selected ? "border-teal-600 bg-teal-50" : "border-slate-200"}`}><input className="mr-3" type="radio" name="session" value={session.id} checked={String(session.id) === selected} onChange={(event) => setSelected(event.target.value)} /><strong>{formatSessionRange(session, timeZone)}</strong><p className="mt-1 text-sm text-slate-600">{session.sessionType} · Stored in UTC, shown in your timezone</p><p className="mt-1 text-xs text-slate-500">LKR {session.consultationFee} · {session.maxPatients} maximum patients</p></label>)}</div><button type="button" onClick={continueToBooking} className="mt-5 rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white">Continue to booking</button></section>
  </PatientShell>;
}
