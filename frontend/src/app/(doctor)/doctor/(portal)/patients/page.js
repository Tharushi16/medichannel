"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import "./patients.css";

function labelStatus(status) {
  return String(status || "").replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function DoctorPatientsPage() {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
      setPatients(await apiFetch(`/doctor/patients${query}`));
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load your patient list."));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  return (
    <main className="patients-page">
      <header className="patients-header">
        <div><p className="patients-label">MEDICHANNEL / DOCTOR</p><h1>My Patients</h1><p>Patients linked to your consultation sessions.</p></div>
        <Link href="/doctor/dashboard" className="back-button">Back to Dashboard</Link>
      </header>

      {error && <div className="patients-error" role="alert">{error}<button type="button" onClick={load}>Retry</button></div>}

      <section className="patients-content">
        <div className="patients-toolbar">
          <div><h2>Patient List</h2><p>Loaded from appointments assigned to you</p></div>
          <input type="text" placeholder="Search by patient name or ID..." value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <div className="patients-table-wrapper">
          <table className="patients-table">
            <thead><tr><th>Patient ID</th><th>Patient Name</th><th>Age</th><th>Gender</th><th>Appointment</th><th>Type</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan="8">Loading patients…</td></tr>}
              {!loading && patients.map((patient) => (
                <tr key={`${patient.id}-${patient.appointmentId}`}>
                  <td>#{patient.id}</td><td>{patient.name}</td><td>{patient.age ?? "—"}</td><td>{patient.gender || "—"}</td>
                  <td>{patient.sessionDate} {patient.appointmentTime}</td><td>{patient.sessionType}</td>
                  <td><span className={`patient-status ${String(patient.status).toLowerCase().replaceAll("_", "-")}`}>{labelStatus(patient.status)}</span></td>
                  <td><Link href={`/doctor/consultations?appointmentId=${patient.appointmentId}`}>Open record</Link></td>
                </tr>
              ))}
              {!loading && !patients.length && <tr><td colSpan="8" className="no-patients">No patients found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
