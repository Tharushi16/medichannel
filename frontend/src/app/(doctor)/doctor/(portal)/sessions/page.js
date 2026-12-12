"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import "./sessions.css";

const ONLINE = "ONLINE";
const WAITING_STATUSES = ["BOOKED", "ARRIVED"];

// Today's date on the device as YYYY-MM-DD. en-CA formats dates this way.
// Uses the device's own time zone, so a clinic in UTC+05:30 never shows
// yesterday's queue before 05:30.
function localToday() {
  return new Intl.DateTimeFormat("en-CA").format(new Date());
}

function labelStatus(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function toClass(value) {
  return String(value || "").toLowerCase().replaceAll("_", "-");
}

function SummaryCard({ label, value, hint, loading }) {
  return (
    <div className="session-stat">
      <span className="session-stat-label">{label}</span>
      <strong className="session-stat-value">{loading ? "—" : value}</strong>
      {hint && !loading && <small className="session-stat-hint">{hint}</small>}
    </div>
  );
}

export default function DoctorSessionsPage() {
  const [date, setDate] = useState("");
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState(null);

  // Read the date after mount so server and browser render the same markup.
  useEffect(() => {
    setDate(localToday());
  }, []);

  const load = useCallback(async () => {
    if (!date) return;
    setLoading(true);
    try {
      setSessions(await apiFetch(`/doctor/sessions?date=${date}`));
    } catch (requestError) {
      setNotice({ type: "error", text: userApiError(requestError, "Unable to load your sessions.") });
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  async function runSessionAction(key, path, success) {
    setBusy(key);
    setNotice(null);
    try {
      await apiFetch(path, { method: "PATCH" });
      setNotice({ type: "success", text: success });
      await load();
    } catch (requestError) {
      setNotice({ type: "error", text: userApiError(requestError, "Unable to update the session.") });
    } finally {
      setBusy("");
    }
  }

  async function updateAppointment(appointment, status) {
    if (status === "NO_SHOW" && !window.confirm(`Mark ${appointment.patientName} as a no-show?`)) return;
    setBusy(`appointment-${appointment.id}-${status}`);
    setNotice(null);
    try {
      await apiFetch(`/doctor/appointments/${appointment.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ appointmentStatus: status }),
      });
      setNotice({ type: "success", text: `Appointment updated to ${labelStatus(status)}.` });
      await load();
    } catch (requestError) {
      setNotice({ type: "error", text: userApiError(requestError, "Unable to update the appointment.") });
    } finally {
      setBusy("");
    }
  }

  function endSession(session) {
    if (!window.confirm("End this session now?")) return;
    runSessionAction(`close-${session.id}`, `/sessions/${session.id}/close`, "Session ended.");
  }

  const stats = useMemo(() => {
    const appointments = sessions.flatMap((session) => session.appointments);
    return {
      total: appointments.length,
      waiting: appointments.filter((item) => WAITING_STATUSES.includes(item.status)).length,
      completed: appointments.filter((item) => item.status === "COMPLETED").length,
    };
  }, [sessions]);

  const activeSession = sessions.find((session) => session.status === "IN_PROGRESS");

  return (
    <main className="sessions-page">
      <header className="sessions-header">
        <div>
          <p className="sessions-eyebrow">MediChannel · Doctor</p>
          <h1>Session management</h1>
          <p className="sessions-subtitle">Run today's sessions and manage the appointment queue.</p>
        </div>
        <Link href="/doctor/dashboard" className="btn btn-navy">Back to dashboard</Link>
      </header>

      <section className="session-summary" aria-label="Summary">
        <SummaryCard label="Appointments" value={stats.total} loading={loading} />
        <SummaryCard label="Waiting" value={stats.waiting} loading={loading} />
        <SummaryCard label="Completed" value={stats.completed} loading={loading} />
        <SummaryCard
          label="Now serving"
          value={activeSession?.nowServingNumber != null ? `#${activeSession.nowServingNumber}` : "—"}
          hint={activeSession ? `${labelStatus(activeSession.sessionType)} session in progress` : "No session in progress"}
          loading={loading}
        />
      </section>

      <div className="session-toolbar">
        <label htmlFor="session-date">Session date</label>
        <input
          id="session-date"
          type="date"
          value={date}
          onChange={(event) => {
            setNotice(null);
            setDate(event.target.value);
          }}
        />
      </div>

      {notice && (
        <div
          className={`session-notice session-notice-${notice.type}`}
          role={notice.type === "error" ? "alert" : "status"}
        >
          <span>{notice.text}</span>
          {notice.type === "error" && (
            <button type="button" className="btn btn-link" onClick={load}>Retry</button>
          )}
        </div>
      )}

      {loading && <div className="session-empty" aria-live="polite">Loading sessions…</div>}
      {!loading && sessions.length === 0 && (
        <div className="session-empty">No sessions assigned for this date.</div>
      )}

      {!loading && sessions.map((session) => {
        const isOpen = session.status === "OPEN";
        const isInProgress = session.status === "IN_PROGRESS";
        const startKey = `start-${session.id}`;
        const nextKey = `next-${session.id}`;
        const closeKey = `close-${session.id}`;

        return (
          <section className="session-card" key={session.id} aria-labelledby={`session-${session.id}-title`}>
            <header className="session-card-header">
              <div>
                <div className="session-card-meta">
                  <span className="session-type">{labelStatus(session.sessionType)} session</span>
                  <span className={`state-pill state-${toClass(session.status)}`}>{labelStatus(session.status)}</span>
                </div>
                <h2 id={`session-${session.id}-title`}>{session.startTime} – {session.endTime}</h2>
              </div>
              <div className="now-serving">
                <span>Now serving</span>
                <strong>{session.nowServingNumber != null ? `#${session.nowServingNumber}` : "—"}</strong>
              </div>
            </header>

            {(isOpen || isInProgress) && (
              <div className="session-card-actions">
                {isOpen && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={busy === startKey}
                    onClick={() => runSessionAction(startKey, `/sessions/${session.id}/start`, "Session started.")}
                  >
                    Start session
                  </button>
                )}
                {isInProgress && (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busy === nextKey}
                      onClick={() => runSessionAction(nextKey, `/sessions/${session.id}/next`, "Next patient called.")}
                    >
                      Call next patient
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={busy === closeKey}
                      onClick={() => endSession(session)}
                    >
                      End session
                    </button>
                  </>
                )}
              </div>
            )}

            <div className="sessions-table-wrapper">
              <table className="sessions-table">
                <caption className="sr-only">
                  Appointments, {session.startTime} to {session.endTime}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Number</th>
                    <th scope="col">Patient</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {session.appointments.map((appointment) => {
                    const isWaiting = WAITING_STATUSES.includes(appointment.status);
                    const showWaitingForCall =
                      appointment.status === "ARRIVED" ||
                      (appointment.status === "BOOKED" && session.sessionType === ONLINE);
                    const noShowKey = `appointment-${appointment.id}-NO_SHOW`;

                    return (
                      <tr
                        key={appointment.id}
                        className={appointment.status === "IN_CONSULTATION" ? "row-current" : undefined}
                      >
                        <td className="cell-number">#{appointment.appointmentNumber}</td>
                        <td>{appointment.patientName}</td>
                        <td>
                          <span className={`status-pill status-${toClass(appointment.status)}`}>
                            {labelStatus(appointment.status)}
                          </span>
                        </td>
                        <td>
                          <div className="row-actions">
                            {isWaiting && (
                              <button
                                type="button"
                                className="btn btn-danger-ghost btn-small"
                                disabled={busy === noShowKey}
                                onClick={() => updateAppointment(appointment, "NO_SHOW")}
                              >
                                No-show
                              </button>
                            )}
                            {showWaitingForCall && <span className="finished-text">Waiting for call</span>}
                            {appointment.status === "IN_CONSULTATION" && (
                              <Link
                                className="btn btn-primary btn-small"
                                href={`/doctor/consultations?appointmentId=${appointment.id}`}
                              >
                                Open record
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {session.appointments.length === 0 && (
                    <tr>
                      <td colSpan={4} className="table-empty">No appointments in this session.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </main>
  );
}
