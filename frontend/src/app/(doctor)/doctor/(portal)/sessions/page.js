"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import "./sessions.css";

function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "UTC" }).format(new Date());
}

function labelStatus(status) {
  return String(status || "").replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function DoctorSessionsPage() {
  const [date, setDate] = useState(today());
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setSessions(await apiFetch(`/doctor/sessions?date=${date}`)); }
    catch (requestError) { setError(userApiError(requestError, "Unable to load your sessions.")); }
    finally { setLoading(false); }
  }, [date]);

  useEffect(() => { load(); }, [load]);

  async function runAction(key, action, success) {
    // Session lifecycle changes must be accepted by Spring Security and persisted server-side.
    setBusy(key); setMessage(""); setError("");
    try { await apiFetch(action, { method: "PATCH" }); setMessage(success); await load(); }
    catch (requestError) { setError(userApiError(requestError, "Unable to update the session.")); }
    finally { setBusy(""); }
  }

  async function updateAppointment(appointmentId, status) {
    const key = `appointment-${appointmentId}-${status}`;
    setBusy(key); setError(""); setMessage("");
    try {
      await apiFetch(`/doctor/appointments/${appointmentId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ appointmentStatus: status })
      });
      setMessage(`Appointment updated to ${labelStatus(status)}.`);
      await load();
    } catch (requestError) { setError(userApiError(requestError, "Unable to update the appointment.")); }
    finally { setBusy(""); }
  }

  const appointmentCount = sessions.reduce((total, session) => total + session.appointments.length, 0);
  const waitingCount = sessions.reduce((total, session) => total + session.appointments.filter((item) => item.status === "BOOKED" || item.status === "ARRIVED").length, 0);
  const completedCount = sessions.reduce((total, session) => total + session.appointments.filter((item) => item.status === "COMPLETED").length, 0);
  const activeSession = sessions.find((session) => session.status === "IN_PROGRESS");

  return (
    <main className="sessions-page">
      <header className="sessions-header">
        <div><p className="sessions-label">MEDICHANNEL / DOCTOR</p><h1>Session Management</h1><p>Manage your persisted sessions and appointment queue.</p></div>
        <Link href="/doctor/dashboard" className="sessions-back-button">Back to Dashboard</Link>
      </header>

      <section className="session-summary">
        <div className="session-stat"><span>Appointments</span><h2>{loading ? "—" : appointmentCount}</h2></div>
        <div className="session-stat"><span>Waiting Patients</span><h2>{loading ? "—" : waitingCount}</h2></div>
        <div className="session-stat"><span>Completed</span><h2>{loading ? "—" : completedCount}</h2></div>
        <div className="session-stat"><span>Active Session</span><h2>{activeSession ? "01" : "00"}</h2></div>
      </section>

      <div className="session-toolbar"><label htmlFor="session-date">Session date</label><input id="session-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></div>
      {message && <div className="session-message" role="status">{message}</div>}
      {error && <div className="session-error" role="alert">{error}<button type="button" onClick={load}>Retry</button></div>}

      {loading && <div className="session-empty">Loading sessions…</div>}
      {!loading && !sessions.length && <div className="session-empty">No sessions assigned for this date.</div>}

      {!loading && sessions.map((session) => (
        <section className="sessions-table-section" key={session.id}>
          <div className="sessions-section-heading">
            <div><h2>{session.sessionType} session · {session.startTime}–{session.endTime}</h2><p>Status: {labelStatus(session.status)} · Now serving #{session.nowServingNumber}</p></div>
            <div className="session-actions">
              {session.status === "OPEN" && <button className="start-button" disabled={busy === `start-${session.id}`} onClick={() => runAction(`start-${session.id}`, `/sessions/${session.id}/start`, "Session started.")}>Start Session</button>}
              {session.status === "IN_PROGRESS" && <><button className="start-button" disabled={busy === `next-${session.id}`} onClick={() => runAction(`next-${session.id}`, `/sessions/${session.id}/next`, "Next patient called.")}>Call Next Patient</button><button className="complete-button" disabled={busy === `close-${session.id}`} onClick={() => runAction(`close-${session.id}`, `/sessions/${session.id}/close`, "Session ended.")}>End Session</button></>}
            </div>
          </div>
          <div className="sessions-table-wrapper">
            <table className="sessions-table"><thead><tr><th>Number</th><th>Patient Name</th><th>Status</th><th>Actions</th></tr></thead><tbody>
              {session.appointments.map((appointment) => <tr key={appointment.id}>
                <td>#{appointment.appointmentNumber}</td><td>{appointment.patientName}</td>
                <td><span className={`session-status ${String(appointment.status).toLowerCase().replaceAll("_", "-")}`}>{labelStatus(appointment.status)}</span></td>
                <td className="session-actions">
                  {(appointment.status === "BOOKED" || appointment.status === "ARRIVED") && <button className="noshow-button" disabled={busy === `appointment-${appointment.id}-NO_SHOW`} onClick={() => updateAppointment(appointment.id, "NO_SHOW")}>No-show</button>}
                  {(appointment.status === "ARRIVED" || (appointment.status === "BOOKED" && session.sessionType === "ONLINE")) && <button className="start-button" disabled={busy === `appointment-${appointment.id}-IN_CONSULTATION`} onClick={() => updateAppointment(appointment.id, "IN_CONSULTATION")}>Start Consultation</button>}
                  {appointment.status === "IN_CONSULTATION" && <Link className="start-button" href={`/doctor/consultations?appointmentId=${appointment.id}`}>Open Record</Link>}
                  {appointment.status === "COMPLETED" && <span className="finished-text">Completed</span>}
                  {appointment.status === "NO_SHOW" && <span className="finished-text">No-show recorded</span>}
                </td>
              </tr>)}
              {!session.appointments.length && <tr><td colSpan="4">No appointments in this session.</td></tr>}
            </tbody></table>
          </div>
        </section>
      ))}
    </main>
  );
}
