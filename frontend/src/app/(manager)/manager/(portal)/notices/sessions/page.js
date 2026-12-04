"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../../lib/api";
import { FormError, FormSuccess } from "../../../../../../components/ui/FormMessages";
import "./sessions.css";

const emptyForm = { doctorId: "", roomId: "", sessionDate: "", startTime: "", endTime: "", sessionType: "PHYSICAL", maxPatients: "10", minutesPerPatient: "15", consultationFee: "0" };

export default function ManagerSessionsPage() {
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [delayMinutes, setDelayMinutes] = useState("15");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    setLoading(true); setError("");
    try {
      const [sessionRows, doctorRows, roomRows] = await Promise.all([apiFetch("/sessions"), apiFetch("/doctors/active"), apiFetch("/rooms/active")]);
      setSessions(sessionRows); setDoctors(doctorRows); setRooms(roomRows);
    } catch (requestError) { setError(userApiError(requestError, "Unable to load sessions.")); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadData(); }, []);

  const doctorLabel = (id) => `Doctor #${id}`;
  const roomLabel = (id) => rooms.find((room) => room.id === id)?.roomName || (id ? `Room #${id}` : "Online");
  const filteredSessions = useMemo(() => sessions.filter((item) => `${item.id} ${item.doctorId} ${item.roomId} ${item.sessionDate} ${item.status}`.toLowerCase().includes(search.toLowerCase())), [sessions, search]);

  async function saveSession(event) {
    event.preventDefault(); setError(""); setSuccess("");
    if (!form.doctorId || !form.sessionDate || !form.startTime || !form.endTime) { setError("Doctor, date, start time and end time are required."); return; }
    if (form.sessionType === "PHYSICAL" && !form.roomId) { setError("A physical session requires a room."); return; }
    try {
      const payload = { doctorId: Number(form.doctorId), roomId: form.sessionType === "ONLINE" ? null : Number(form.roomId), sessionDate: form.sessionDate, startTime: form.startTime, endTime: form.endTime, sessionType: form.sessionType, maxPatients: Number(form.maxPatients), minutesPerPatient: Number(form.minutesPerPatient), consultationFee: Number(form.consultationFee) };
      const saved = await apiFetch(editingId ? `/sessions/${editingId}` : "/sessions", { method: editingId ? "PUT" : "POST", body: JSON.stringify(payload) });
      setSessions((current) => editingId ? current.map((item) => item.id === saved.id ? saved : item) : [...current, saved]);
      setForm(emptyForm); setEditingId(null); setSuccess("Session saved successfully.");
    } catch (requestError) { setError(userApiError(requestError, "Unable to save the session.")); }
  }

  async function sessionAction(id, action, message) {
    setError(""); setSuccess("");
    try { const updated = await apiFetch(`/sessions/${id}/${action}`, { method: "PATCH" }); setSessions((current) => current.map((item) => item.id === updated.id ? updated : item)); setSuccess(message); }
    catch (requestError) { setError(userApiError(requestError, "Unable to update the session.")); }
  }

  function delaySession(id) {
    const minutes = Number(delayMinutes);
    if (!Number.isInteger(minutes) || minutes <= 0) {
      setError("Delay must be a whole number greater than zero.");
      return;
    }
    sessionAction(id, `delay?additionalDelayMinutes=${minutes}`, `Session delayed by ${minutes} minutes.`);
  }

  const scheduledCount = sessions.filter((item) => item.status === "SCHEDULED").length;
  const ongoingCount = sessions.filter((item) => ["OPEN", "IN_PROGRESS"].includes(item.status)).length;
  const completedCount = sessions.filter((item) => item.status === "COMPLETED").length;

  return <main className="manager-session-page">
    <header className="manager-session-header"><div><p className="manager-session-brand">MEDICHANNEL / MANAGER</p><h1>Session Management</h1><p>Create and manage real doctor sessions in the database.</p></div><Link href="/manager/dashboard" className="manager-session-back">Back to Dashboard</Link></header>
    <section className="manager-session-stats"><div className="manager-session-stat-card"><span>Total Sessions</span><strong>{sessions.length}</strong></div><div className="manager-session-stat-card"><span>Scheduled</span><strong>{scheduledCount}</strong></div><div className="manager-session-stat-card"><span>Ongoing</span><strong>{ongoingCount}</strong></div><div className="manager-session-stat-card"><span>Completed</span><strong>{completedCount}</strong></div></section>
    <section className="manager-session-panel"><h2>{editingId ? "Edit Doctor Session" : "Create New Session"}</h2><FormError message={error} /><FormSuccess message={success} /><form className="manager-session-form" onSubmit={saveSession}>
      <div className="manager-session-field"><label>Doctor</label><select value={form.doctorId} onChange={(event) => setForm({ ...form, doctorId: event.target.value })} required><option value="">Select Doctor</option>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctorLabel(doctor.id)} · {doctor.slmcNumber}</option>)}</select></div>
      <div className="manager-session-field"><label>Session Type</label><select value={form.sessionType} onChange={(event) => setForm({ ...form, sessionType: event.target.value })}><option value="PHYSICAL">Physical</option><option value="ONLINE">Online</option></select></div>
      <div className="manager-session-field"><label>Room</label><select value={form.roomId} onChange={(event) => setForm({ ...form, roomId: event.target.value })} disabled={form.sessionType === "ONLINE"}><option value="">Select Room</option>{rooms.map((room) => <option key={room.id} value={room.id}>{room.roomName}</option>)}</select></div>
      <div className="manager-session-field"><label>Session Date</label><input type="date" value={form.sessionDate} onChange={(event) => setForm({ ...form, sessionDate: event.target.value })} required /></div>
      <div className="manager-session-field"><label>Start Time</label><input type="time" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} required /></div>
      <div className="manager-session-field"><label>End Time</label><input type="time" value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })} required /></div>
      <div className="manager-session-field"><label>Maximum Patients</label><input type="number" min="1" max="60" value={form.maxPatients} onChange={(event) => setForm({ ...form, maxPatients: event.target.value })} /></div>
      <div className="manager-session-field"><label>Minutes Per Patient</label><input type="number" min="5" max="30" value={form.minutesPerPatient} onChange={(event) => setForm({ ...form, minutesPerPatient: event.target.value })} /></div>
      <div className="manager-session-field"><label>Consultation Fee</label><input type="number" min="0" step="0.01" value={form.consultationFee} onChange={(event) => setForm({ ...form, consultationFee: event.target.value })} /></div>
      <div className="manager-session-form-actions"><button type="submit" className="manager-session-submit">{editingId ? "Update Session" : "Add Session"}</button>{editingId && <button type="button" className="manager-session-cancel" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel Edit</button>}</div>
    </form></section>
    <section className="manager-session-panel"><div className="manager-session-list-heading"><div><h2>Doctor Sessions</h2><p>View and manage persisted schedules.</p></div><div className="flex flex-wrap gap-2"><input aria-label="Delay minutes" className="manager-session-search" type="number" min="1" max="1440" value={delayMinutes} onChange={(event) => setDelayMinutes(event.target.value)} placeholder="Delay minutes" /><input className="manager-session-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by ID, doctor, room or date..." /></div></div><div className="manager-session-table-wrapper"><table className="manager-session-table"><thead><tr><th>ID</th><th>Doctor</th><th>Room</th><th>Date</th><th>Time</th><th>Status</th><th>Actions</th></tr></thead><tbody>{loading ? <tr><td colSpan="7" className="manager-session-empty">Loading sessions...</td></tr> : filteredSessions.map((item) => <tr key={item.id}><td>#{item.id}</td><td>{doctorLabel(item.doctorId)}</td><td>{roomLabel(item.roomId)}</td><td>{item.sessionDate}</td><td>{item.startTime} - {item.endTime}</td><td><span className={`manager-session-status ${item.status.toLowerCase()}`}>{item.status}</span></td><td><div className="manager-session-actions"><button className="manager-session-edit" onClick={() => { setEditingId(item.id); setForm({ doctorId: String(item.doctorId), roomId: item.roomId ? String(item.roomId) : "", sessionDate: item.sessionDate, startTime: item.startTime, endTime: item.endTime, sessionType: item.sessionType, maxPatients: String(item.maxPatients), minutesPerPatient: String(item.minutesPerPatient), consultationFee: String(item.consultationFee) }); }}>Edit</button>{item.status === "SCHEDULED" && <button className="manager-session-submit" onClick={() => sessionAction(item.id, "open", "Session opened.")}>Open</button>}{["OPEN", "IN_PROGRESS"].includes(item.status) && <button className="manager-session-submit" onClick={() => sessionAction(item.id, "close", "Session closed.")}>Close</button>}{item.status !== "CANCELLED" && item.status !== "COMPLETED" && <button className="manager-session-submit" onClick={() => delaySession(item.id)}>Delay</button>}{item.status !== "CANCELLED" && item.status !== "COMPLETED" && <button className="manager-session-delete" onClick={() => sessionAction(item.id, "cancel", "Session cancelled.")}>Cancel</button>}</div></td></tr>)}{!loading && filteredSessions.length === 0 && <tr><td colSpan="7" className="manager-session-empty">No sessions found.</td></tr>}</tbody></table></div></section>
  </main>;
}
