
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { FormError, FormSuccess } from "../../../../../components/ui/FormMessages";
import "./reception.css";

function getToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function formatTime(value) {
  if (!value) return "—";

  const [hours, minutes] = String(value).split(":").map(Number);
  const date = new Date();

  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-LK", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusClass(status) {
  const classes = {
    BOOKED: "reception-status-booked",
    ARRIVED: "reception-status-arrived",
    IN_CONSULTATION: "reception-status-in_consultation",
    COMPLETED: "reception-status-completed",
    NO_SHOW: "reception-status-no_show",
    CANCELLED: "reception-status-cancelled",
  };

  return `reception-status ${classes[status] || ""}`;
}

export default function ReceptionPage() {
  const [date] = useState(getToday);

  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [patientId, setPatientId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [reason, setReason] = useState("Walk-in appointment");

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [appointmentRows, patientRows, sessionRows] =
        await Promise.all([
          apiFetch(`/manager/appointments?date=${date}`),
          apiFetch("/manager/patients"),
          apiFetch("/sessions"),
        ]);

      setAppointments(
        Array.isArray(appointmentRows) ? appointmentRows : []
      );

      setPatients(
        Array.isArray(patientRows) ? patientRows : []
      );

      // Only OPEN sessions can accept new appointments.
      setSessions(
        (Array.isArray(sessionRows) ? sessionRows : []).filter(
          (session) =>
            session.sessionDate === date &&
            session.status === "OPEN"
        )
      );
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to load reception and walk-in data."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const patientName = useCallback(
    (id) => {
      const patient = patients.find(
        (item) => Number(item.id) === Number(id)
      );

      return patient?.name || `Patient #${id}`;
    },
    [patients]
  );

  const filteredAppointments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return appointments.filter((item) => {
      const values = [
        item.id,
        item.patientName,
        patientName(item.patientId),
        item.doctorId,
        item.sessionId,
        item.appointmentNumber,
        item.status,
      ];

      return values
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [appointments, search, patientName]);

  const statistics = useMemo(
    () => ({
      total: appointments.length,
      waiting: appointments.filter(
        (item) => item.status === "BOOKED"
      ).length,
      arrived: appointments.filter(
        (item) => item.status === "ARRIVED"
      ).length,
      consultation: appointments.filter(
        (item) => item.status === "IN_CONSULTATION"
      ).length,
      completed: appointments.filter(
        (item) => item.status === "COMPLETED"
      ).length,
      noShow: appointments.filter(
        (item) => item.status === "NO_SHOW"
      ).length,
    }),
    [appointments]
  );

  async function registerWalkIn(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!patientId || !sessionId || !reason.trim()) {
      setError("Patient, session and reason are required.");
      return;
    }

    setSaving(true);

    try {
      await apiFetch("/appointments", {
        method: "POST",
        body: JSON.stringify({
          patientId: Number(patientId),
          sessionId: Number(sessionId),
          reasonForVisit: reason.trim(),
        }),
      });

      setPatientId("");
      setSessionId("");
      setReason("Walk-in appointment");

      setSuccess(
        "Walk-in appointment registered successfully."
      );

      await loadData();
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to register the walk-in appointment."
        )
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id, appointmentStatus) {
    setError("");
    setSuccess("");
    setBusyId(id);

    try {
      const updated = await apiFetch(
        `/manager/appointments/${id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ appointmentStatus }),
        }
      );

      setAppointments((current) =>
        current.map((item) =>
          Number(item.id) === Number(id)
            ? {
                ...item,
                status: updated.appointmentStatus,
              }
            : item
        )
      );

      setSuccess(
        `Appointment #${id} status updated successfully.`
      );
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to update appointment status."
        )
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="reception-page">
      {/* PAGE HEADER */}
      <header className="reception-header">
        <div>
          <p className="reception-brand">
            MEDICHANNEL / MANAGER
          </p>

          <h1>Reception & Walk-in Management</h1>

          <p>
            Manage patient arrivals, check-ins and walk-in
            appointments from one place.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="reception-secondary-button"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>

          <Link
            href="/manager/dashboard"
            className="reception-back"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <FormError message={error} />
      <FormSuccess message={success} />

      {/* STATISTICS */}
      <section className="reception-stats">
        <div className="reception-stat-card">
          <span>Total Appointments</span>
          <strong>{statistics.total}</strong>
        </div>

        <div className="reception-stat-card">
          <span>Waiting</span>
          <strong>{statistics.waiting}</strong>
        </div>

        <div className="reception-stat-card">
          <span>Checked-in</span>
          <strong>{statistics.arrived}</strong>
        </div>

        <div className="reception-stat-card">
          <span>In Consultation</span>
          <strong>{statistics.consultation}</strong>
        </div>

        <div className="reception-stat-card">
          <span>Completed</span>
          <strong>{statistics.completed}</strong>
        </div>

        <div className="reception-stat-card">
          <span>No-show</span>
          <strong>{statistics.noShow}</strong>
        </div>
      </section>

      {/* WALK-IN REGISTRATION */}
      <section className="reception-panel">
        <div className="reception-panel-heading">
          <p className="reception-eyebrow">
            PATIENT SERVICES
          </p>

          <h2>Register Walk-in Appointment</h2>

          <p className="reception-description">
            Register an existing patient for an available
            hospital session.
          </p>
        </div>

        <form
          className="reception-form"
          onSubmit={registerWalkIn}
        >
          <div className="reception-field">
            <label htmlFor="walkin-patient">
              Existing Patient
            </label>

            <select
              id="walkin-patient"
              value={patientId}
              onChange={(event) =>
                setPatientId(event.target.value)
              }
              required
            >
              <option value="">Select patient</option>

              {patients.map((patient) => (
                <option
                  key={patient.id}
                  value={patient.id}
                >
                  {patient.name} (#{patient.id})
                </option>
              ))}
            </select>
          </div>

          <div className="reception-field">
            <label htmlFor="walkin-session">
              Today's Available Session
            </label>

            <select
              id="walkin-session"
              value={sessionId}
              onChange={(event) =>
                setSessionId(event.target.value)
              }
              required
            >
              <option value="">Select session</option>

              {sessions.map((session) => (
                <option
                  key={session.id}
                  value={session.id}
                >
                  Session #{session.id}
                  {" · "}
                  Doctor #{session.doctorId}
                  {" · "}
                  {formatTime(session.startTime)}
                  {" · "}
                  {session.sessionType}
                </option>
              ))}
            </select>

            {sessions.length === 0 && !loading && (
              <small className="reception-field-help">
                No open sessions are available today.
              </small>
            )}
          </div>

          <div className="reception-field reception-field-full">
            <label htmlFor="walkin-reason">
              Reason for Visit
            </label>

            <textarea
              id="walkin-reason"
              value={reason}
              onChange={(event) =>
                setReason(event.target.value)
              }
              maxLength={2000}
              rows={3}
              required
            />
          </div>

          <div className="reception-form-actions">
            <button
              type="submit"
              className="reception-primary-button"
              disabled={saving || loading || sessions.length === 0}
            >
              {saving
                ? "Registering..."
                : "Register Walk-in Appointment"}
            </button>
          </div>
        </form>
      </section>

      {/* APPOINTMENT MANAGEMENT */}
      <section className="reception-panel">
        <div className="reception-list-heading">
          <div>
            <p className="reception-eyebrow">
              DAILY OPERATIONS
            </p>

            <h2>Today's Appointments</h2>

            <p className="reception-description">
              {date} · Hospital local time (Asia/Colombo).
            </p>
          </div>

          <div className="reception-list-tools">
            <input
              type="search"
              className="reception-search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search patient, appointment or doctor..."
              aria-label="Search appointments"
            />
          </div>
        </div>

        <div className="reception-table-wrapper">
          <table className="reception-table">
            <thead>
              <tr>
                <th>Appointment</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Session</th>
                <th>Time</th>
                <th>Status</th>
                <th>Update Status</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="reception-empty"
                  >
                    Loading appointments...
                  </td>
                </tr>
              ) : (
                filteredAppointments.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>#{item.id}</strong>

                      <span className="reception-cell-subtitle">
                        Queue No. {item.appointmentNumber}
                      </span>
                    </td>

                    <td>
                      <strong>
                        {item.patientName ||
                          patientName(item.patientId)}
                      </strong>
                    </td>

                    <td>Doctor #{item.doctorId}</td>

                    <td>Session #{item.sessionId}</td>

                    <td>{formatTime(item.startTime)}</td>

                    <td>
                      <span className={statusClass(item.status)}>
                        {String(item.status).replaceAll("_", " ")}
                      </span>
                    </td>

                    <td>
                      <select
                        className="reception-status-select"
                        value={item.status}
                        disabled={
                          busyId === item.id ||
                          ["COMPLETED", "CANCELLED", "NO_SHOW"].includes(
                            item.status
                          )
                        }
                        onChange={(event) =>
                          updateStatus(
                            item.id,
                            event.target.value
                          )
                        }
                        aria-label={`Update appointment ${item.id} status`}
                      >
                        <option value="BOOKED">Waiting</option>
                        <option value="ARRIVED">Checked-in</option>
                        <option value="IN_CONSULTATION">
                          In Consultation
                        </option>
                        <option value="COMPLETED">Completed</option>
                        <option value="NO_SHOW">No-show</option>
                      </select>

                      {busyId === item.id && (
                        <small className="reception-field-help">
                          Updating...
                        </small>
                      )}
                    </td>
                  </tr>
                ))
              )}

              {!loading && filteredAppointments.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="reception-empty"
                  >
                    No appointments found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
