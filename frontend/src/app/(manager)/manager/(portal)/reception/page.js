"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { FormError, FormSuccess } from "../../../../../components/ui/FormMessages";
import "./reception.css";

// Use the browser's local date so the queue stays correct around midnight in
// non-UTC locations such as Sri Lanka.
const today = () => {
  const current = new Date();
  const month = String(current.getMonth() + 1).padStart(2, "0");
  const day = String(current.getDate()).padStart(2, "0");
  return `${current.getFullYear()}-${month}-${day}`;
};

export default function ReceptionPage() {
  const [walkInMode, setWalkInMode] = useState(false);
  const [date] = useState(today);
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [patientId, setPatientId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [reason, setReason] = useState("Walk-in appointment");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    setLoading(true); setError("");
    try { const [appointmentRows, patientRows, sessionRows] = await Promise.all([apiFetch(`/manager/appointments?date=${date}`), apiFetch("/manager/patients"), apiFetch("/sessions")]); setAppointments(appointmentRows); setPatients(patientRows); // AppointmentService accepts bookings only for OPEN sessions; SCHEDULED sessions would always fail when selected.
      setSessions(sessionRows.filter((item) => item.sessionDate === date && item.status === "OPEN")); }
    catch (requestError) { setError(userApiError(requestError, "Unable to load reception data.")); }
    finally { setLoading(false); }
  }
  useEffect(() => { setWalkInMode(window.location.pathname.endsWith("/walk-in")); loadData(); }, [date]);

  const patientName = (id) => patients.find((item) => item.id === id)?.name || `Patient #${id}`;
  const filtered = useMemo(() => appointments.filter((item) => `${item.id} ${item.patientName} ${item.status} ${item.doctorId}`.toLowerCase().includes(search.toLowerCase())), [appointments, search]);

  async function registerWalkIn(event) {
    event.preventDefault(); setError(""); setSuccess("");
    if (!patientId || !sessionId || !reason.trim()) { setError("Patient, session and reason are required."); return; }
    try { await apiFetch("/appointments", { method: "POST", body: JSON.stringify({ patientId: Number(patientId), sessionId: Number(sessionId), reasonForVisit: reason.trim() }) }); setPatientId(""); setSessionId(""); setReason("Walk-in appointment"); setSuccess("Walk-in appointment registered successfully."); await loadData(); }
    catch (requestError) { setError(userApiError(requestError, "Unable to register the walk-in appointment.")); }
  }

  async function updateStatus(id, appointmentStatus) {
    try { const updated = await apiFetch(`/manager/appointments/${id}/status`, { method: "PATCH", body: JSON.stringify({ appointmentStatus }) }); setAppointments((current) => current.map((item) => item.id === id ? { ...item, status: updated.appointmentStatus } : item)); }
    catch (requestError) { setError(userApiError(requestError, "Unable to update appointment status.")); }
  }

  const waiting = appointments.filter((item) => item.status === "BOOKED").length;
  const arrived = appointments.filter((item) => item.status === "ARRIVED").length;
  const consultation = appointments.filter((item) => item.status === "IN_CONSULTATION").length;
  const completed = appointments.filter((item) => item.status === "COMPLETED").length;

  const title = walkInMode ? "Walk-in Appointments" : "Reception & Check-in";
  const description = walkInMode ? "Register real walk-in appointments for existing patients and today's sessions." : "Manage real patient arrivals and today's appointments.";
  return <main className="reception-page"><header className="reception-header"><div><p className="reception-brand">MEDICHANNEL / MANAGER</p><h1>{title}</h1><p>{description}</p></div><Link href="/manager/dashboard" className="reception-back">Back to Dashboard</Link></header><section className="reception-stats"><div className="reception-stat-card"><span>Total Appointments</span><strong>{appointments.length}</strong></div><div className="reception-stat-card"><span>Waiting</span><strong>{waiting}</strong></div><div className="reception-stat-card"><span>Checked-in</span><strong>{arrived}</strong></div><div className="reception-stat-card"><span>In Consultation</span><strong>{consultation}</strong></div><div className="reception-stat-card"><span>Completed</span><strong>{completed}</strong></div></section><section className="reception-panel"><h2>Register Walk-in Appointment</h2><FormError message={error} /><FormSuccess message={success} /><form className="reception-form" onSubmit={registerWalkIn}><div className="reception-field"><label>Existing Patient</label><select value={patientId} onChange={(event) => setPatientId(event.target.value)} required><option value="">Select patient</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name} (#{patient.id})</option>)}</select></div><div className="reception-field"><label>Today&apos;s Session</label><select value={sessionId} onChange={(event) => setSessionId(event.target.value)} required><option value="">Select session</option>{sessions.map((session) => <option key={session.id} value={session.id}>Session #{session.id} · Doctor #{session.doctorId} · {session.startTime}</option>)}</select></div><div className="reception-field"><label>Reason for Visit</label><input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={2000} required /></div><div className="reception-form-actions"><button type="submit" className="reception-primary-button">Register Appointment</button></div></form></section><section className="reception-panel"><div className="reception-list-heading"><div><h2>Today&apos;s Appointments</h2><p>{date} · Loaded from PostgreSQL.</p></div><input className="reception-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search patient, ID or doctor..." /></div><div className="reception-table-wrapper"><table className="reception-table"><thead><tr><th>Appointment</th><th>Patient</th><th>Doctor</th><th>Session</th><th>Time</th><th>Status</th><th>Update</th></tr></thead><tbody>{loading ? <tr><td colSpan="7" className="reception-empty">Loading appointments...</td></tr> : filtered.map((item) => <tr key={item.id}><td>#{item.id} · No. {item.appointmentNumber}</td><td>{item.patientName || patientName(item.patientId)}</td><td>Doctor #{item.doctorId}</td><td>#{item.sessionId}</td><td>{item.startTime}</td><td>{item.status}</td><td><select className="reception-status-select" value={item.status} onChange={(event) => updateStatus(item.id, event.target.value)}><option value="BOOKED">Waiting</option><option value="ARRIVED">Checked-in</option><option value="IN_CONSULTATION">In Consultation</option><option value="COMPLETED">Completed</option><option value="NO_SHOW">No-show</option></select></td></tr>)}{!loading && filtered.length === 0 && <tr><td colSpan="7" className="reception-empty">No appointments found.</td></tr>}</tbody></table></div></section></main>;
}
