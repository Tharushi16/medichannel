"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import "./dashboard.css";

function today() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "UTC",
  }).format(new Date());
}

function labelStatus(status) {
  return String(status || "")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function DoctorDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    // Dashboard numbers are calculated by the backend for the selected Colombo date.
    setLoading(true);
    setError("");

    try {
      setData(await apiFetch(`/doctor/overview?date=${today()}`));
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to load your Doctor dashboard."
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const appointments = useMemo(
    () =>
      (data?.sessions || []).flatMap((session) =>
        (session.appointments || []).map((appointment) => ({
          ...appointment,
          session,
        }))
      ),
    [data]
  );

  return (
    <main className="doctor-dashboard">

      {/* Dashboard Header */}
      <header className="dashboard-header">
        <div>
          <p className="dashboard-label">
            MEDICHANNEL / DOCTOR
          </p>

          <h1>Doctor Dashboard</h1>

          <p>
            Welcome back
            {data?.profile?.fullName
              ? `, ${data.profile.fullName}`
              : ""}.
            Here is your daily overview.
          </p>
        </div>
      </header>

      {/* Error Message */}
      {error && (
        <div className="dashboard-error" role="alert">
          {error}
          <button type="button" onClick={load}>
            Retry
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <section className="summary-cards" aria-busy={loading}>
        {[
          ["Total Patients", data?.totalPatients ?? "—", "Today's appointments"],
          ["Waiting Patients", data?.waitingPatients ?? "—", "Patients in queue"],
          ["Completed Patients", data?.completedPatients ?? "—", "Completed today"],
          ["Remaining Sessions", data?.remainingSessions ?? "—", "Sessions to attend"],
        ].map(([title, value, hint]) => (
          <div className="summary-card" key={title}>
            <span>{title}</span>
            <h2>{value}</h2>
            <p>{hint}</p>
          </div>
        ))}
      </section>

      {/* Today's Sessions */}
      <section className="session-section">
        <div className="section-heading">
          <div>
            <h2>Today&apos;s Sessions</h2>
            <p>
              Appointments loaded from the hospital database
            </p>
          </div>

          <Link
            href="/doctor/sessions"
            className="view-button"
          >
            View All Sessions
          </Link>
        </div>

        <div className="table-wrapper">
          <table className="session-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Patient Name</th>
                <th>Appointment No.</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td colSpan="4">
                    Loading today&apos;s appointments…
                  </td>
                </tr>
              )}

              {!loading &&
                appointments.map((appointment) => (
                  <tr key={appointment.id}>
                    <td>{appointment.session.startTime}</td>
                    <td>{appointment.patientName}</td>
                    <td>#{appointment.appointmentNumber}</td>
                    <td>
                      <span
                        className={`status-badge ${String(
                          appointment.status
                        )
                          .toLowerCase()
                          .replaceAll("_", "-")}`}
                      >
                        {labelStatus(appointment.status)}
                      </span>
                    </td>
                  </tr>
                ))}

              {!loading && !appointments.length && (
                <tr>
                  <td colSpan="4">
                    No appointments scheduled for today.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="quick-actions">
        <h2>Quick Actions</h2>

        <div className="action-list">
          <Link href="/doctor/patients">View Patients</Link>
          <Link href="/doctor/sessions">Manage Sessions</Link>
          <Link href="/doctor/consultations">
            Consultation Records
          </Link>
          <Link href="/doctor/online-consultations">
            Online Consultations
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="doctor-dashboard-footer">
        <p>
          © 2026 MediChannel. Hospital Management System.
        </p>
      </footer>

    </main>
  );
}





