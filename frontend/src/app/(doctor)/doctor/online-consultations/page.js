"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../lib/api";
import { connectRealtime } from "../../../../lib/realtime";
import "./online-consultations.css";

export default function OnlineConsultationsPage() {
  const [patients, setPatients] = useState([]);
  const [selected, setSelected] = useState(null);
  const [consultation, setConsultation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [prescription, setPrescription] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadPatients = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const data = await apiFetch(`/doctor/patients${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ""}`);
      setPatients(data.filter((patient) => patient.sessionType === "ONLINE"));
    } catch (requestError) { setError(userApiError(requestError, "Unable to load online appointments.")); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { const timer = setTimeout(loadPatients, 250); return () => clearTimeout(timer); }, [loadPatients]);

  const loadConsultation = useCallback(async (patient) => {
    setSelected(patient); setConsultation(null); setMessages([]); setError(""); setSuccess("");
    setDiagnosis(""); setNotes(""); setPrescription("");
    try {
      const record = await apiFetch(`/doctor/appointments/${patient.appointmentId}/consultation`);
      setConsultation(record); setDiagnosis(record.diagnosisSummary || ""); setNotes(record.consultationNotes || ""); setPrescription(record.prescription || "");
      setMessages(await apiFetch(`/doctor/consultations/${record.id}/messages`));
    } catch (requestError) {
      if (requestError?.status !== 404) setError(userApiError(requestError, "Unable to load the consultation room."));
    }
  }, []);

  useEffect(() => {
    if (!consultation?.id) return undefined;
    let close = () => {};
    let timer;
    connectRealtime()
      .then((client) => {
        close = client.subscribe(`/topic/consultations/${consultation.id}`, (incoming) => {
          setMessages((current) => current.some((item) => item.id === incoming.id) ? current : [...current, incoming]);
        });
        return client;
      })
      .catch(() => {
        // REST polling remains available when the local WebSocket endpoint is unavailable.
        timer = setInterval(async () => {
          try { setMessages(await apiFetch(`/doctor/consultations/${consultation.id}/messages`)); } catch { /* keep the current chat visible during a transient failure */ }
        }, 3000);
      });
    return () => { close(); if (timer) clearInterval(timer); };
  }, [consultation]);

  async function startConsultation() {
    if (!selected) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      if (selected.status !== "IN_CONSULTATION") {
        await apiFetch(`/doctor/appointments/${selected.appointmentId}/status`, { method: "PATCH", body: JSON.stringify({ appointmentStatus: "IN_CONSULTATION" }) });
      }
      const record = await apiFetch(`/doctor/appointments/${selected.appointmentId}/consultation/open`, { method: "POST" });
      setConsultation(record); setSuccess("Online consultation room opened securely.");
      await loadPatients();
    } catch (requestError) { setError(userApiError(requestError, "Unable to start the online consultation.")); }
    finally { setBusy(false); }
  }

  async function sendMessage(event) {
    event.preventDefault();
    if (!consultation?.id || !message.trim()) return;
    setBusy(true); setError("");
    try { const sent = await apiFetch(`/doctor/consultations/${consultation.id}/messages`, { method: "POST", body: JSON.stringify({ message: message.trim() }) }); setMessages((current) => current.some((item) => item.id === sent.id) ? current : [...current, sent]); setMessage(""); }
    catch (requestError) { setError(userApiError(requestError, "Unable to send the message.")); }
    finally { setBusy(false); }
  }

  async function saveMedicalDetails(complete) {
    if (!selected || !consultation?.id) return;
    if (!diagnosis.trim() || !notes.trim() || !prescription.trim()) { setError("Diagnosis, consultation notes and prescription are required."); return; }
    setBusy(true); setError(""); setSuccess("");
    try {
      const record = await apiFetch(`/doctor/appointments/${selected.appointmentId}/consultation`, { method: "PUT", body: JSON.stringify({ diagnosisSummary: diagnosis, advice: "Online consultation advice recorded in the consultation notes.", prescription, consultationNotes: notes, complete }) });
      setConsultation(record); setSuccess(complete ? "Consultation completed and saved securely." : "Medical details saved securely.");
      await loadPatients();
    } catch (requestError) { setError(userApiError(requestError, "Unable to save medical details.")); }
    finally { setBusy(false); }
  }

  return (
    <main className="online-page">
      <header className="online-header"><div><p className="online-label">MEDICHANNEL / DOCTOR</p><h1>Online Consultations</h1><p>Manage real online appointments and encrypted doctor-patient chat.</p></div><Link href="/doctor/dashboard" className="back-button">Back to Dashboard</Link></header>
      {error && <div className="online-error" role="alert">{error}<button type="button" onClick={loadPatients}>Retry</button></div>}
      {success && <div className="online-success" role="status">{success}</div>}
      <section className="online-layout">
        <aside className="online-patient-list"><div className="online-list-header"><h2>Online Appointments</h2><input type="search" placeholder="Search patients" value={search} onChange={(event) => setSearch(event.target.value)} /></div>{loading ? <p>Loading appointments…</p> : patients.length === 0 ? <p>No online appointments found.</p> : patients.map((patient) => <button type="button" key={patient.appointmentId} className={selected?.appointmentId === patient.appointmentId ? "selected" : ""} onClick={() => loadConsultation(patient)}><strong>#{patient.appointmentNumber} · {patient.name}</strong><span>{patient.sessionDate} {patient.appointmentTime}</span><small>{patient.status}</small></button>)}</aside>
        <section className="online-room">{!selected ? <div className="online-empty"><h2>Select an online appointment</h2><p>Choose a patient to open the secure consultation room.</p></div> : <>
          <div className="online-room-header"><div><h2>{selected.name}</h2><p>Appointment #{selected.appointmentNumber} · {selected.sessionDate} {selected.appointmentTime}</p></div>{!consultation && <button type="button" className="start-button" disabled={busy} onClick={startConsultation}>{busy ? "Opening…" : "Start Consultation"}</button>}{consultation && !consultation.completedAt && <span className="online-active-status">Room active</span>}</div>
          {!consultation ? <div className="online-empty"><p>The room opens only after the appointment is moved to IN_CONSULTATION.</p></div> : <div className="consultation-grid"><div className="consultation-card"><h3>Private Chat</h3><div className="chat-messages">{messages.length === 0 ? <p className="chat-empty">No messages yet.</p> : messages.map((item) => <div key={item.id} className={`chat-message ${item.senderUserId ? "doctor-message" : ""}`}><small>User #{item.senderUserId}</small><p>{item.message || "Encrypted message unavailable"}</p></div>)}</div><form className="chat-form" onSubmit={sendMessage}><input required maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Type a message..." disabled={Boolean(consultation.completedAt)} /><button type="submit" disabled={busy || Boolean(consultation.completedAt)}>Send</button></form></div><form className="consultation-card medical-form" onSubmit={(event) => { event.preventDefault(); saveMedicalDetails(false); }}><h3>Medical Notes</h3><label htmlFor="online-diagnosis">Diagnosis</label><textarea id="online-diagnosis" required maxLength={5000} value={diagnosis} onChange={(event) => setDiagnosis(event.target.value)} disabled={Boolean(consultation.completedAt)} /><label htmlFor="online-notes">Consultation Notes</label><textarea id="online-notes" required maxLength={20000} value={notes} onChange={(event) => setNotes(event.target.value)} disabled={Boolean(consultation.completedAt)} /><label htmlFor="online-prescription">Prescription</label><textarea id="online-prescription" required maxLength={10000} value={prescription} onChange={(event) => setPrescription(event.target.value)} disabled={Boolean(consultation.completedAt)} /><div className="online-form-actions"><button className="save-btn" type="submit" disabled={busy || Boolean(consultation.completedAt)}>Save Details</button><button className="end-btn" type="button" disabled={busy || Boolean(consultation.completedAt)} onClick={() => saveMedicalDetails(true)}>End Consultation</button></div></form></div>}
        </>}</section>
      </section>
    </main>
  );
}
