"use client";

import { useEffect, useMemo, useState } from "react";
import PatientShell, { usePatientTimeZone } from "../../../../components/layout/PatientShell";
import { apiFetch, userApiError } from "../../../../lib/api";
import { decoratePatientAppointment, formatSessionRange } from "../../../../lib/patient";

/** Loads completed appointments and persisted feedback so patients can review each visit once. */
export default function PatientFeedbackPage() {
  const [appointments, setAppointments] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const timeZone = usePatientTimeZone();

  /** Refreshes completed appointments and previously submitted feedback from the API. */
  async function loadFeedback() {
    try {
      const [items, ownFeedback, allSessions, publicDoctors] = await Promise.all([apiFetch("/appointments/mine"), apiFetch("/feedback/mine"), apiFetch("/sessions"), apiFetch("/doctors/public")]);
      setAppointments(items);
      setFeedback(ownFeedback);
      setSessions(allSessions);
      setDoctors(publicDoctors);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load feedback options."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadFeedback(); }, []);

  const completed = useMemo(() => appointments.filter((item) => item.appointmentStatus === "COMPLETED" && !feedback.some((entry) => entry.appointmentId === item.id)).map((item) => decoratePatientAppointment(item, sessions, doctors)), [appointments, feedback, sessions, doctors]);

  /** Submits a review to the server, where ownership and completion are checked again. */
  async function submitFeedback(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!selectedId || !comment.trim()) { setError("Choose a completed appointment and enter your feedback."); return; }
    setSaving(true);
    try {
      await apiFetch(`/feedback/appointments/${selectedId}`, { method: "POST", body: JSON.stringify({ rating: Number(rating), comment: comment.trim() }) });
      setMessage("Thank you. Your feedback was submitted for manager review.");
      setSelectedId("");
      setComment("");
      await loadFeedback();
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to submit feedback."));
    } finally {
      setSaving(false);
    }
  }

  return <PatientShell title="Feedback" subtitle="Share feedback about completed appointments and review your submitted responses.">
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">Leave feedback</h2>{error && <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{message && <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}{loading ? <p className="mt-4 text-slate-500">Loading completed appointments...</p> : completed.length === 0 ? <p className="mt-4 rounded-lg bg-slate-50 p-4 text-slate-600">There are no completed appointments awaiting feedback.</p> : <form className="mt-4 space-y-4" onSubmit={submitFeedback}><label className="block text-sm font-medium">Completed appointment<select className="mt-1 w-full rounded-lg border p-3" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}><option value="">Choose an appointment</option>{completed.map((item) => <option key={item.id} value={item.id}>{item.doctor?.fullName || `Doctor #${item.session?.doctorId}`} · {formatSessionRange(item.session, timeZone)} · #{item.appointmentNumber}</option>)}</select></label><label className="block text-sm font-medium">Rating<select className="mt-1 w-full rounded-lg border p-3" value={rating} onChange={(event) => setRating(event.target.value)}>{[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}</select></label><label className="block text-sm font-medium">Comment<textarea className="mt-1 min-h-32 w-full rounded-lg border p-3" maxLength={2000} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Tell us about your experience." /></label><button disabled={saving} className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-50">{saving ? "Submitting..." : "Submit feedback"}</button></form>}</section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">Your submitted feedback</h2><div className="mt-4 space-y-3">{feedback.length === 0 ? <p className="rounded-lg bg-slate-50 p-4 text-slate-600">No feedback submitted yet.</p> : feedback.map((item) => <article key={item.id} className="rounded-xl border border-slate-200 p-4"><div className="flex justify-between"><strong>{item.rating} / 5</strong><span className="text-xs text-slate-500">{item.approved ? "Published" : "Pending review"}</span></div><p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{item.comment}</p></article>)}</div></section>
    </div>
  </PatientShell>;
}
