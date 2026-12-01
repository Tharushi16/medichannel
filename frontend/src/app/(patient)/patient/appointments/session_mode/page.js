"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { formatSessionRange, readableStatus } from "../../../../../lib/patient";

/** Creates the appointment against the selected live session after validating the reason. */
function SessionModeContent() {
  const router = useRouter();
  const params = useSearchParams();
  const sessionId = params.get("sessionId");
  const [session, setSession] = useState(null);
  const [doctor, setDoctor] = useState(null);
  const [timeZone, setTimeZone] = useState("UTC");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sessionId) { setError("Choose a session before continuing."); setLoading(false); return undefined; }
    let active = true;
    Promise.all([apiFetch(`/sessions/${sessionId}`), apiFetch("/doctors/public"), apiFetch("/patients/me")])
      .then(([sessionData, doctors, patient]) => { if (active) { setSession(sessionData); setDoctor((doctors || []).find((item) => item.id === sessionData.doctorId)); setTimeZone(patient.timeZone || "UTC"); } })
      .catch((requestError) => active && setError(userApiError(requestError)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [sessionId]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (reason.trim().length < 3) { setError("Please enter a reason for the visit."); return; }
    setSaving(true); setError("");
    try {
      const patient = await apiFetch("/patients/me");
      const appointment = await apiFetch("/appointments", { method: "POST", body: JSON.stringify({ sessionId: Number(sessionId), patientId: patient.id, reasonForVisit: reason.trim() }) });
      router.push(`/patient/appointments/receipt?appointmentId=${appointment.id}`);
    } catch (requestError) { setError(userApiError(requestError)); } finally { setSaving(false); }
  }

  return <section className="mx-auto max-w-3xl"><div className="mb-6"><p className="text-sm font-semibold uppercase tracking-widest text-teal-700">Confirm booking</p><h2 className="mt-2 text-3xl font-semibold">Session details and reason</h2><p className="mt-1 text-slate-500">The appointment number and payment status will be assigned by the server.</p></div>{loading ? <div className="rounded-2xl border bg-white p-8">Loading session...</div> : !session || !doctor ? <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-700">{error || "This session is no longer available."}</div> : <form onSubmit={handleSubmit} className="rounded-2xl border bg-white p-6 shadow-sm"><div className="rounded-xl bg-slate-50 p-4"><p className="text-sm font-semibold text-teal-700">{doctor.specialisationName}</p><h3 className="text-xl font-semibold">{doctor.fullName}</h3><p className="mt-2 text-slate-600">{formatSessionRange(session, timeZone)}</p><p className="mt-1 text-sm text-slate-500">{readableStatus(session.sessionType)} · LKR {Number(session.consultationFee || 0).toLocaleString()}</p></div><label className="mt-6 block font-semibold" htmlFor="reason">Reason for visit *</label><textarea id="reason" required minLength={3} maxLength={2000} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-2 min-h-32 w-full rounded-lg border p-3" placeholder="Briefly describe why you need this consultation" />{error && <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-700">{error}</div>}<div className="mt-6 flex flex-wrap justify-between gap-3"><button type="button" onClick={() => router.back()} className="rounded-lg border px-4 py-3 font-semibold">Back</button><button type="submit" disabled={saving} className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:bg-slate-300">{saving ? "Booking..." : "Confirm appointment"}</button></div></form>}</section>;
}

export default function SessionModePage() {
  return <Suspense fallback={<section className="rounded-2xl border bg-white p-8">Loading session...</section>}><SessionModeContent /></Suspense>;
}
