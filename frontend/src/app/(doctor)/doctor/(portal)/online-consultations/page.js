"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { MessageMinus, MessagePlus } from "@deemlol/next-icons";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { connectRealtime } from "../../../../../lib/realtime";
import "./online-consultations.css";

export default function OnlineConsultationsPage() {
  const emptyMedication = () => ({ name: "", dosage: "", frequency: "", duration: "" });
  const [patients, setPatients] = useState([]);
  const [selected, setSelected] = useState(null);
  const [consultation, setConsultation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [medications, setMedications] = useState([emptyMedication()]);
  const [noMedication, setNoMedication] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [typing, setTyping] = useState(false);
  const realtimeRef = useRef(null);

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
    setDiagnosis(""); setNotes(""); setMedications([emptyMedication()]); setNoMedication(false);
    try {
      const record = await apiFetch(`/doctor/appointments/${patient.appointmentId}/consultation`);
      setConsultation(record); setDiagnosis(record.diagnosisSummary || ""); setNotes(record.consultationNotes || "");
      setMedications(record.prescriptions?.length ? record.prescriptions : [emptyMedication()]);
      setNoMedication(Boolean(record.completedAt && !record.prescriptions?.length));
      setMessages(await apiFetch(`/doctor/consultations/${record.id}/messages`));
    } catch (requestError) {
      if (requestError?.status !== 404) setError(userApiError(requestError, "Unable to load the consultation room."));
    }
  }, []);

  useEffect(() => {
    if (!consultation?.id) return undefined;
    let unsubscribe = () => {};
    let timer;
    connectRealtime({ onStatus: setConnectionStatus })
      .then((client) => {
        realtimeRef.current = client;
        unsubscribe = client.subscribe(`/topic/consultations/${consultation.id}`, (incoming) => {
          if (Object.prototype.hasOwnProperty.call(incoming, "message")) {
            setMessages((current) => current.some((item) => item.id === incoming.id) ? current : [...current, incoming]);
          } else if (incoming.senderUserId !== undefined) {
            setTyping(Boolean(incoming.typing));
          }
        });
        return client;
      })
      .catch(() => {
        // REST polling remains available when the local WebSocket endpoint is unavailable.
        timer = setInterval(async () => {
          try { setMessages(await apiFetch(`/doctor/consultations/${consultation.id}/messages`)); } catch { /* keep the current chat visible during a transient failure */ }
        }, 3000);
      });
    return () => { unsubscribe(); realtimeRef.current?.close(); realtimeRef.current = null; setTyping(false); if (timer) clearInterval(timer); };
  }, [consultation]);

  async function startConsultation() {
    if (!selected) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      // Read current persisted state; do not trust the status from the list loaded earlier.
      const appointment = await apiFetch(`/appointments/${selected.appointmentId}`);

      if (appointment.appointmentStatus !== "IN_CONSULTATION") {
        const [session, sessionAppointments] = await Promise.all([
          apiFetch(`/sessions/${appointment.sessionId}`),
          apiFetch(`/appointments/session/${appointment.sessionId}`),
        ]);

        if (session.status !== "IN_PROGRESS") {
          throw new Error("The doctor must start this session before opening an online consultation.");
        }

        const eligibleStatus = session.sessionType === "PHYSICAL" ? "ARRIVED" : "BOOKED";
        const nextAppointment = (sessionAppointments || [])
          .filter((item) => item.appointmentStatus === eligibleStatus)
          .filter((item) => Number(item.appointmentNumber) > Number(session.nowServingNumber || 0))
          .sort((a, b) => Number(a.appointmentNumber) - Number(b.appointmentNumber))[0];

        if (!nextAppointment || String(nextAppointment.id) !== String(appointment.id)) {
          throw new Error(nextAppointment
            ? `Please call the next patient first: appointment #${nextAppointment.appointmentNumber}.`
            : "There are no eligible patients waiting in this session.");
        }

        await apiFetch(`/sessions/${appointment.sessionId}/next`, { method: "PATCH" });
      }

      const record = await apiFetch(`/doctor/appointments/${selected.appointmentId}/consultation/open`, { method: "POST" });
      setConsultation(record);
      setSuccess("Online consultation room opened securely.");
      await loadPatients();
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to start the online consultation."));
    } finally {
      setBusy(false);
    }
  }

  async function sendMessage(event) {
    event.preventDefault();
    if (!consultation?.id || !message.trim()) return;
    setBusy(true); setError("");
    try {
      if (realtimeRef.current) {
        realtimeRef.current.send(`/app/consultations/${consultation.id}/send`, { message: message.trim() });
        realtimeRef.current.send(`/app/consultations/${consultation.id}/typing`, { typing: false });
      } else {
        const sent = await apiFetch(`/doctor/consultations/${consultation.id}/messages`, { method: "POST", body: JSON.stringify({ message: message.trim() }) });
        setMessages((current) => current.some((item) => item.id === sent.id) ? current : [...current, sent]);
      }
      setMessage("");
    }
    catch (requestError) { setError(userApiError(requestError, "Unable to send the message.")); }
    finally { setBusy(false); }
  }

  function updateMessage(event) {
    const value = event.target.value;
    setMessage(value);
    if (realtimeRef.current) {
      try { realtimeRef.current.send(`/app/consultations/${consultation.id}/typing`, { typing: Boolean(value.trim()) }); } catch { /* reconnect status is displayed in the room */ }
    }
  }

  async function saveMedicalDetails(complete) {
    if (!selected || !consultation?.id) return;
    if (!diagnosis.trim() || !notes.trim() || (!noMedication && medications.some((item) => !item.name.trim() || !item.dosage.trim() || !item.frequency.trim() || !item.duration.trim()))) {
      setError("Diagnosis and consultation notes are required. Complete every medication field or select consultation only.");
      return;
    }
    setBusy(true); setError(""); setSuccess("");
    try {
      const record = await apiFetch(`/doctor/appointments/${selected.appointmentId}/consultation`, { method: "PUT", body: JSON.stringify({ diagnosisSummary: diagnosis, advice: "Online consultation advice recorded in the consultation notes.", prescriptions: noMedication ? [] : medications, consultationNotes: notes, complete }) });
      setConsultation(record); setSuccess(complete ? "Consultation completed and saved securely." : "Medical details saved securely.");
      await loadPatients();
    } catch (requestError) { setError(userApiError(requestError, "Unable to save medical details.")); }
    finally { setBusy(false); }
  }

  function changeMedication(index, event) {
    // Keeps each medication row independent so adding a second medicine never overwrites the first.
    const { name, value } = event.target;
    setMedications((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, [name]: value } : item));
  }

  function addMedication() {
    // Adds a blank row; browser and backend validation require all four medicine details before saving.
    setMedications((current) => [...current, emptyMedication()]);
  }

  function removeMedication(index) {
    // Keep one row visible so an empty prescription cannot be submitted accidentally.
    setMedications((current) => current.length === 1 ? current : current.filter((_, itemIndex) => itemIndex !== index));
  }

  return (
    <main className="online-page">
      <header className="online-header"><div><p className="online-label">MEDICHANNEL / DOCTOR</p><h1>Online Consultations</h1><p>Manage real online appointments and encrypted doctor-patient chat.</p></div><Link href="/doctor/dashboard" className="back-button">Back to Dashboard</Link></header>
      {error && <div className="online-error" role="alert">{error}<button type="button" onClick={loadPatients}>Retry</button></div>}
      {success && <div className="online-success" role="status">{success}</div>}
      <section className="online-layout">
        <aside className="online-patient-list"><div className="online-list-header"><h2>Online Appointments</h2><input type="search" placeholder="Search patients" value={search} onChange={(event) => setSearch(event.target.value)} /></div>{loading ? <p>Loading appointmentsâ€¦</p> : patients.length === 0 ? <p>No online appointments found.</p> : patients.map((patient) => <button type="button" key={patient.appointmentId} className={selected?.appointmentId === patient.appointmentId ? "selected" : ""} onClick={() => loadConsultation(patient)}><strong>#{patient.appointmentNumber} Â· {patient.name}</strong><span>{patient.sessionDate} {patient.appointmentTime}</span><small>{patient.status}</small></button>)}</aside>
        <section className="online-room">{!selected ? <div className="online-empty"><h2>Select an online appointment</h2><p>Choose a patient to open the secure consultation room.</p></div> : <>
          <div className="online-room-header"><div><h2>{selected.name}</h2><p>Appointment #{selected.appointmentNumber} Â· {selected.sessionDate} {selected.appointmentTime}</p></div>{!consultation && <button type="button" className="start-button" disabled={busy} onClick={startConsultation}>{busy ? "Openingâ€¦" : "Start Consultation"}</button>}{consultation && !consultation.completedAt && <span className="online-active-status">{connectionStatus === "connected" ? "Live chat connected" : connectionStatus === "reconnecting" ? "Reconnectingâ€¦" : "Room active"}</span>}</div>
          {typing && <p className="chat-empty">Patient is typingâ€¦</p>}
          {!consultation ? <div className="online-empty"><p>The room opens only after the appointment is moved to IN_CONSULTATION.</p></div> : <div className="consultation-grid"><div className="consultation-card"><h3>Private Chat</h3><div className="chat-messages">{messages.length === 0 ? <p className="chat-empty">No messages yet.</p> : messages.map((item) => <div key={item.id} className={`chat-message ${item.senderUserId ? "doctor-message" : ""}`}><small>User #{item.senderUserId}</small><p>{item.message || "Encrypted message unavailable"}</p></div>)}</div><form className="chat-form" onSubmit={sendMessage}><input required maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Type a message..." disabled={Boolean(consultation.completedAt)} /><button type="submit" disabled={busy || Boolean(consultation.completedAt)}>Send</button></form></div><form className="consultation-card medical-form" onSubmit={(event) => { event.preventDefault(); saveMedicalDetails(false); }}><h3>Medical Notes</h3><label htmlFor="online-diagnosis">Diagnosis</label><textarea id="online-diagnosis" required maxLength={5000} value={diagnosis} onChange={(event) => setDiagnosis(event.target.value)} disabled={Boolean(consultation.completedAt)} /><label htmlFor="online-notes">Consultation Notes</label><textarea id="online-notes" required maxLength={20000} value={notes} onChange={(event) => setNotes(event.target.value)} disabled={Boolean(consultation.completedAt)} /><div className="prescription-heading"><div><h3>Prescriptions</h3><p>Add medicine only when the patient needs a prescription.</p></div><button type="button" className="add-medication-button" onClick={addMedication} disabled={Boolean(consultation.completedAt) || noMedication}><MessagePlus size={17} /> Add medication</button></div><label className="consultation-only-option"><input type="checkbox" checked={noMedication} onChange={(event) => { const checked = event.target.checked; setNoMedication(checked); if (!checked && !medications.length) setMedications([emptyMedication()]); }} disabled={Boolean(consultation.completedAt)} /> Consultation only â€” no medication prescribed</label>{!noMedication && medications.map((medication, index) => <div className="medication-card" key={`online-medication-${index}`}><div className="medication-card-header"><strong>Medication {index + 1}</strong>{medications.length > 1 && <button type="button" className="remove-medication-button" onClick={() => removeMedication(index)} disabled={Boolean(consultation.completedAt)}><MessageMinus size={16} /> Remove</button>}</div><div className="medication-fields"><div><label htmlFor={`online-medication-name-${index}`}>Medication Name *</label><input id={`online-medication-name-${index}`} name="name" required maxLength={500} value={medication.name} onChange={(event) => changeMedication(index, event)} disabled={Boolean(consultation.completedAt)} /></div><div><label htmlFor={`online-medication-dosage-${index}`}>Dosage *</label><input id={`online-medication-dosage-${index}`} name="dosage" required maxLength={200} value={medication.dosage} onChange={(event) => changeMedication(index, event)} disabled={Boolean(consultation.completedAt)} /></div><div><label htmlFor={`online-medication-frequency-${index}`}>Frequency *</label><input id={`online-medication-frequency-${index}`} name="frequency" required maxLength={200} value={medication.frequency} onChange={(event) => changeMedication(index, event)} disabled={Boolean(consultation.completedAt)} /></div><div><label htmlFor={`online-medication-duration-${index}`}>Duration *</label><input id={`online-medication-duration-${index}`} name="duration" required maxLength={200} value={medication.duration} onChange={(event) => changeMedication(index, event)} disabled={Boolean(consultation.completedAt)} /></div></div></div>)}<div className="online-form-actions"><button className="save-btn" type="submit" disabled={busy || Boolean(consultation.completedAt)}>Save Details</button><button className="end-btn" type="button" disabled={busy || Boolean(consultation.completedAt)} onClick={() => saveMedicalDetails(true)}>End Consultation</button></div></form></div>}
        </>}</section>
      </section>
    </main>
  );
}