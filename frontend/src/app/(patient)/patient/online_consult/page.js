"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { apiFetch, userApiError } from "../../../../lib/api";
import { formatPatientDate, formatSessionRange, readableStatus } from "../../../../lib/patient";
import { connectRealtime } from "../../../../lib/realtime";

function PrescriptionList({ prescriptions }) {
  if (!prescriptions?.length) return <span>Not recorded</span>;
  return <ul className="mt-2 list-disc space-y-1 pl-5">{prescriptions.map((item, index) => <li key={`${item.name}-${index}`}><span className="font-semibold">{item.name}</span> — {item.dosage}, {item.frequency}, {item.duration}</li>)}</ul>;
}

/** Loads the patient's online appointments and uses the protected chat endpoints for the selected consultation. */
export default function PatientOnlineConsultationPage() {
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [consultation, setConsultation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [timeZone, setTimeZone] = useState("UTC");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState("");
  const realtimeRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.all([apiFetch("/appointments/mine"), apiFetch("/sessions"), apiFetch("/doctors/public"), apiFetch("/patients/me")])
      .then(([appointmentData, sessionData, doctorData, patient]) => {
        if (!active) return;
        const online = (appointmentData || []).filter((appointment) => sessionData?.some((session) => session.id === appointment.sessionId && session.sessionType === "ONLINE") && ["BOOKED", "ARRIVED", "IN_CONSULTATION", "COMPLETED"].includes(appointment.appointmentStatus));
        const queryId = typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("appointmentId");
        setAppointments(online); setSessions(sessionData || []); setDoctors(doctorData || []); setTimeZone(patient.timeZone || "UTC"); setSelectedId(String(online.find((item) => String(item.id) === queryId)?.id || online[0]?.id || ""));
      })
      .catch((requestError) => active && setError(userApiError(requestError)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const records = useMemo(() => appointments.map((appointment) => { const session = sessions.find((item) => item.id === appointment.sessionId); return { appointment, session, doctor: doctors.find((item) => item.id === session?.doctorId) }; }), [appointments, sessions, doctors]);
  const selected = records.find((item) => String(item.appointment.id) === String(selectedId));

  useEffect(() => {
    if (!selected) { setConsultation(null); setMessages([]); return undefined; }
    let active = true;
    setConsultation(null); setMessages([]); setError("");
    apiFetch(`/consultations/appointment/${selected.appointment.id}`)
      .then(async (consultationData) => { if (!active) return; setConsultation(consultationData); setMessages(await apiFetch(`/consultations/${consultationData.id}/messages`)); })
      .catch((requestError) => active && setError(userApiError(requestError, "The doctor has not opened this consultation room yet.")));
    return () => { active = false; };
  }, [selected]);

  useEffect(() => {
    if (!consultation?.id) return undefined;
    let active = true;
    let unsubscribe = () => {};
    connectRealtime({ onStatus: setConnectionStatus }).then((client) => {
      if (!active) { client.close(); return; }
      realtimeRef.current = client;
      unsubscribe = client.subscribe(`/topic/consultations/${consultation.id}`, (incoming) => {
        if (Object.prototype.hasOwnProperty.call(incoming, "message")) {
          setMessages((current) => current.some((item) => item.id === incoming.id) ? current : [...current, incoming]);
        } else if (incoming.senderUserId !== undefined) {
          setTyping(Boolean(incoming.typing));
        }
      });
    }).catch(() => setConnectionStatus("unavailable"));
    return () => { active = false; unsubscribe(); realtimeRef.current?.close(); realtimeRef.current = null; setTyping(false); };
  }, [consultation?.id]);

  async function sendMessage(event) {
    event.preventDefault();
    if (!message.trim() || !consultation) return;
    setSending(true); setError("");
    try {
      if (realtimeRef.current) {
        realtimeRef.current.send(`/app/consultations/${consultation.id}/send`, { message: message.trim() });
        realtimeRef.current.send(`/app/consultations/${consultation.id}/typing`, { typing: false });
      } else {
        const sent = await apiFetch(`/consultations/${consultation.id}/messages`, { method: "POST", body: JSON.stringify({ message: message.trim() }) });
        setMessages((current) => [...current, sent]);
      }
      setMessage("");
    } catch (requestError) { setError(userApiError(requestError)); } finally { setSending(false); }
  }

  function updateMessage(event) {
    const value = event.target.value;
    setMessage(value);
    if (realtimeRef.current) {
      try { realtimeRef.current.send(`/app/consultations/${consultation.id}/typing`, { typing: Boolean(value.trim()) }); } catch { /* reconnect status is shown in the room */ }
    }
  }

  return <section className="mx-auto max-w-6xl"><header className="mb-6"><p className="text-sm font-semibold uppercase tracking-widest text-teal-700">MediChannel / Patient</p><h1 className="mt-2 text-3xl font-semibold">Online consultation</h1><p className="mt-1 text-slate-500">Private chat and consultation records are available only to you and your treating doctor.</p></header>{error && <p role="alert" className="mb-4 rounded-lg bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}<section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">{loading ? <p className="text-slate-500">Loading online appointments...</p> : records.length === 0 ? <p className="rounded-lg bg-slate-50 p-4 text-slate-600">No online appointments are available.</p> : <div className="grid gap-5 lg:grid-cols-[280px_1fr]"><div className="space-y-2">{records.map((item) => <button type="button" key={item.appointment.id} onClick={() => setSelectedId(String(item.appointment.id))} className={`w-full rounded-xl border p-3 text-left ${String(item.appointment.id) === String(selectedId) ? "border-teal-600 bg-teal-50" : "border-slate-200"}`}><strong className="block">{item.doctor?.fullName || `Doctor #${item.session?.doctorId}`}</strong><span className="text-sm text-slate-600">{formatSessionRange(item.session, timeZone)} · #{item.appointment.appointmentNumber}</span><span className="mt-1 block text-xs text-slate-500">{readableStatus(item.appointment.appointmentStatus)}</span></button>)}</div><div className="rounded-xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{selected?.doctor?.fullName || "Consultation room"}</h2>{selected && <p className="text-sm text-slate-500">{formatSessionRange(selected.session, timeZone)} · Appointment #{selected.appointment.appointmentNumber}</p>}</div>{consultation && <span className="text-xs font-semibold text-slate-500">{connectionStatus === "connected" ? "Live chat connected" : connectionStatus === "reconnecting" ? "Reconnecting…" : "Chat offline"}</span>}</div>{!consultation ? <p className="mt-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">The doctor has not opened this consultation room yet.</p> : <><div className="mt-4 max-h-80 space-y-3 overflow-y-auto rounded-lg bg-slate-50 p-3">{messages.length === 0 ? <p className="text-sm text-slate-500">No messages yet.</p> : messages.map((item) => <div key={item.id} className="rounded-lg bg-white p-3 shadow-sm"><p className="text-sm">{item.message}</p><time className="mt-1 block text-xs text-slate-400">{formatPatientDate(item.sentAt, { dateStyle: "medium", timeStyle: "short" }, timeZone)}</time></div>)}{typing && <p className="text-xs italic text-slate-500">Your doctor is typing…</p>}</div>{!consultation.completedAt && <form className="mt-4 flex gap-2" onSubmit={sendMessage}><input className="min-w-0 flex-1 rounded-lg border p-3" value={message} onChange={updateMessage} maxLength={1000} placeholder="Write a private message..." /><button className="rounded-lg bg-teal-700 px-4 font-semibold text-white disabled:opacity-50" disabled={sending}>{sending ? "Sending" : "Send"}</button></form>}{consultation.completedAt && <div className="mt-5 rounded-lg bg-emerald-50 p-4 text-sm"><strong>Consultation summary</strong><p className="mt-2">Diagnosis: {consultation.diagnosisSummary || "Not recorded"}</p><p>Advice: {consultation.advice || "Not recorded"}</p><div className="mt-2"><span>Prescriptions:</span><PrescriptionList prescriptions={consultation.prescriptions} /></div></div>}</>}</div></div>}</section></section>;
}
