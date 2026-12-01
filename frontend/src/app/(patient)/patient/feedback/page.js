"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../lib/api";
import { formatSessionRange, readableStatus } from "../../../../lib/patient";

/** Loads completed visits and submits feedback through the patient-owned API. */
export default function PatientFeedbackPage() {
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [timeZone, setTimeZone] = useState("UTC");
  const [drafts, setDrafts] = useState({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    try { const [appointmentData, sessionData, doctorData, feedbackData, patient] = await Promise.all([apiFetch("/appointments/mine"), apiFetch("/sessions"), apiFetch("/doctors/public"), apiFetch("/feedback/mine"), apiFetch("/patients/me")]); setAppointments(appointmentData || []); setSessions(sessionData || []); setDoctors(doctorData || []); setFeedback(feedbackData || []); setTimeZone(patient.timeZone || "UTC"); setError(""); } catch (requestError) { setError(userApiError(requestError)); }
  }
  useEffect(() => { load(); }, []);

  const visits = useMemo(() => appointments.filter((appointment) => appointment.appointmentStatus === "COMPLETED").map((appointment) => { const session = sessions.find((item) => item.id === appointment.sessionId); return { appointment, session, doctor: doctors.find((item) => item.id === session?.doctorId) }; }), [appointments, sessions, doctors]);
  const submitted = new Set(feedback.map((item) => item.appointmentId));

  async function submit(appointmentId) {
    const draft = drafts[appointmentId] || {};
    if (!draft.rating || !draft.comment?.trim()) { setError("Select a rating and enter a comment before submitting."); return; }
    try { await apiFetch(`/feedback/appointments/${appointmentId}`, { method: "POST", body: JSON.stringify({ rating: Number(draft.rating), comment: draft.comment.trim() }) }); setMessage("Thank you. Your feedback was submitted."); setError(""); await load(); } catch (requestError) { setError(userApiError(requestError)); }
  }

  return <section className="mx-auto max-w-5xl"><div className="mb-6"><p className="text-sm font-semibold uppercase tracking-widest text-teal-700">Feedback</p><h2 className="mt-2 text-3xl font-semibold">Tell us about your visit</h2><p className="mt-1 text-slate-500">Only completed appointments can receive feedback.</p></div>{error && <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div>}{message && <div className="mb-4 rounded-lg bg-emerald-50 p-4 text-emerald-700">{message}</div>}<div className="space-y-4">{visits.length === 0 ? <div className="rounded-2xl border bg-white p-8 text-slate-600">No completed visits are available yet.</div> : visits.map(({ appointment, session, doctor }) => <article key={appointment.id} className="rounded-2xl border bg-white p-5 shadow-sm"><div className="flex flex-wrap justify-between gap-3"><div><p className="font-semibold text-teal-700">{doctor?.specialisationName || "Consultation"}</p><h3 className="text-xl font-semibold">{doctor?.fullName || "Doctor"}</h3><p className="mt-1 text-sm text-slate-500">{formatSessionRange(session, timeZone)} · Appointment #{appointment.appointmentNumber}</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">{readableStatus(appointment.appointmentStatus)}</span></div>{submitted.has(appointment.id) ? <p className="mt-5 rounded-lg bg-slate-50 p-3 text-slate-600">Feedback submitted. Thank you.</p> : <div className="mt-5 grid gap-3 md:grid-cols-[180px_1fr_auto]"><select value={drafts[appointment.id]?.rating || ""} onChange={(event) => setDrafts({ ...drafts, [appointment.id]: { ...drafts[appointment.id], rating: event.target.value } })} className="rounded-lg border p-3" aria-label="Rating"><option value="">Rating</option>{[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}</select><textarea value={drafts[appointment.id]?.comment || ""} onChange={(event) => setDrafts({ ...drafts, [appointment.id]: { ...drafts[appointment.id], comment: event.target.value } })} className="min-h-12 rounded-lg border p-3" placeholder="Share your experience" maxLength={2000} /><button type="button" onClick={() => submit(appointment.id)} className="rounded-lg bg-teal-700 px-4 py-3 font-semibold text-white">Submit</button></div>}</article>)}</div>{feedback.length > 0 && <section className="mt-8 rounded-2xl border bg-white p-5"><h3 className="text-xl font-semibold">Your submitted feedback</h3><div className="mt-4 space-y-2">{feedback.map((item) => <div key={item.id} className="rounded-lg bg-slate-50 p-3"><span className="font-semibold">{item.rating}/5</span><span className="ml-3 text-slate-600">{item.comment}</span></div>)}</div></section>}</section>;
}
