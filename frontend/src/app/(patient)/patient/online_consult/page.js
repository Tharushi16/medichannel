"use client";

import { useEffect, useMemo, useState } from "react";
import PatientShell, { usePatientTimeZone } from "../../../../components/layout/PatientShell";
import { apiFetch, userApiError } from "../../../../lib/api";
import { decoratePatientAppointment, readableStatus, formatPatientDate, formatSessionRange } from "../../../../lib/patient";

function PrescriptionList({ prescriptions, legacyPrescription }) {
  if (prescriptions?.length) {
    return <ul className="mt-1 list-disc space-y-1 pl-5">{prescriptions.map((item, index) => <li key={`${item.name}-${index}`}><span className="font-semibold">{item.name}</span> — {item.dosage}, {item.frequency}, {item.duration}</li>)}</ul>;
  }
  return <span>{legacyPrescription || "Not recorded"}</span>;
}

/** Provides a real patient online-consultation view backed by the consultation and chat APIs. */
export default function PatientOnlineConsultationPage() {
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [consultation, setConsultation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const timeZone = usePatientTimeZone();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAllRead = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, unread: false })));
  };

  const handleSelectAlert = (id) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, unread: false } : a))
    );
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!draftMessage.trim()) return;

    const formattedTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        sender: "patient",
        text: draftMessage.trim(),
        time: formattedTime,
        status: "Sent",
      },
    ]);
    setDraftMessage("");
  };

  const handlePrintSummary = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  }

  return <PatientShell title="Online consultation" subtitle="Private chat and consultation records are available only to you and your treating doctor.">
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {loading ? <p className="text-slate-500">Loading online appointments...</p> : onlineAppointments.length === 0 ? <p className="rounded-lg bg-slate-50 p-4 text-slate-600">No online appointments are available.</p> : <div className="grid gap-5 lg:grid-cols-[280px_1fr]"><div className="space-y-2">{onlineAppointments.map((item) => <button type="button" key={item.id} onClick={() => setSelectedId(String(item.id))} className={`w-full rounded-xl border p-3 text-left ${String(item.id) === selectedId ? "border-teal-600 bg-teal-50" : "border-slate-200"}`}><strong className="block">{item.doctor?.fullName || `Doctor #${item.session?.doctorId}`}</strong><span className="text-sm text-slate-600">{formatSessionRange(item.session, timeZone)} · #{item.appointmentNumber}</span><span className="mt-1 block text-xs text-slate-500">{readableStatus(item.appointmentStatus)}</span></button>)}</div><div className="rounded-xl border border-slate-200 p-4"><h2 className="font-semibold">{selected?.doctor?.fullName || "Consultation room"}</h2>{selected && <p className="text-sm text-slate-500">{formatSessionRange(selected.session, timeZone)} · Appointment #{selected.appointmentNumber}</p>}{!consultation ? <p className="mt-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">The doctor has not opened this consultation room yet. This page will check again automatically.</p> : <><div className="mt-4 max-h-80 space-y-3 overflow-y-auto rounded-lg bg-slate-50 p-3">{messages.length === 0 ? <p className="text-sm text-slate-500">No messages yet.</p> : messages.map((item) => <div key={item.id} className="rounded-lg bg-white p-3 shadow-sm"><p className="text-sm">{item.message}</p><time className="mt-1 block text-xs text-slate-400">{item.createdAt ? formatPatientDate(item.createdAt, { dateStyle: "medium", timeStyle: "short" }, timeZone) : ""}</time></div>)}</div><form className="mt-4 flex gap-2" onSubmit={sendMessage}><input className="min-w-0 flex-1 rounded-lg border p-3" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={1000} placeholder="Write a private message..." /><button className="rounded-lg bg-teal-700 px-4 font-semibold text-white disabled:opacity-50" disabled={sending}>{sending ? "Sending" : "Send"}</button></form>{consultation.completedAt && <div className="mt-5 rounded-lg bg-emerald-50 p-4 text-sm"><strong>Consultation summary</strong><p className="mt-2">Diagnosis: {consultation.diagnosisSummary || "Not recorded"}</p><p>Advice: {consultation.advice || "Not recorded"}</p><div className="mt-2"><span>Prescriptions:</span><PrescriptionList prescriptions={consultation.prescriptions} legacyPrescription={consultation.prescription} /></div></div>}</>}</div></div>}
    </section>
  </PatientShell>;
}
