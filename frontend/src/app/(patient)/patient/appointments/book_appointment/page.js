"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import PatientShell, { usePatientTimeZone } from "../../../../../components/layout/PatientShell";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { formatSessionRange } from "../../../../../lib/patient";

/** Loads the real public catalogue and the authenticated patient before showing bookable sessions. */
export default function BookAppointmentPage() {
  const router = useRouter();
  const [patient, setPatient] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [specialisations, setSpecialisations] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [filters, setFilters] = useState({ doctorId: "", specialisationId: "", date: "", sessionType: "" });
  const [selectedSession, setSelectedSession] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const timeZone = usePatientTimeZone();

  useEffect(() => {
    // All options come from PostgreSQL-backed endpoints, so a new doctor or
    // session becomes available without editing this page.
    const query = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
    const queryDoctorId = query.get("doctorId") || "";
    const querySessionId = query.get("sessionId") || "";
    if (queryDoctorId) setFilters((current) => ({ ...current, doctorId: queryDoctorId }));
    if (querySessionId) setSelectedSession(querySessionId);
    Promise.all([
      apiFetch("/patients/me"),
      apiFetch("/doctors/public"),
      apiFetch("/specialisations"),
      apiFetch("/sessions")
    ]).then(([profile, publicDoctors, activeSpecialisations, allSessions]) => {
      setPatient(profile);
      setDoctors(publicDoctors);
      setSpecialisations(activeSpecialisations.filter((item) => item.active));
      setSessions(allSessions);
    }).catch((requestError) => setError(userApiError(requestError, "Unable to load appointment options."))).finally(() => setLoading(false));
  }, []);

  const bookableSessions = useMemo(() => sessions.filter((session) => {
    // The backend accepts bookings only after a manager opens the session.
    if (session.status !== "OPEN") return false;
    if (filters.doctorId && String(session.doctorId) !== filters.doctorId) return false;
    if (filters.specialisationId) {
      const doctor = doctors.find((item) => item.id === session.doctorId);
      if (!doctor || String(doctor.specialisationId) !== filters.specialisationId) return false;
    }
    if (filters.date && session.sessionDate !== filters.date) return false;
    if (filters.sessionType && session.sessionType !== filters.sessionType) return false;
    return true;
  }), [sessions, doctors, filters]);

  /** Sends a booking request with the patient ID resolved from the authenticated profile. */
  async function submitBooking(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!selectedSession || !reason.trim()) {
      setError("Choose a session and enter the reason for your visit.");
      return;
    }
    setSaving(true);
    try {
      const appointment = await apiFetch("/appointments", {
        method: "POST",
        body: JSON.stringify({ sessionId: Number(selectedSession), patientId: patient.id, reasonForVisit: reason.trim() })
      });
      setSuccess(`Appointment #${appointment.appointmentNumber} was created successfully.`);
      setReason("");
      setSelectedSession("");
      router.push(`/patient/appointments/confirm_recipt?appointmentId=${appointment.id}`);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to create the appointment."));
    } finally {
      setSaving(false);
    }
  }

  return <PatientShell title="Book an appointment" subtitle="Choose a real available session and reserve your queue number.">
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {success && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}
      <div className="grid gap-4 md:grid-cols-4">
        <label className="text-sm font-medium">Doctor<select className="mt-1 w-full rounded-lg border p-2" value={filters.doctorId} onChange={(event) => setFilters({ ...filters, doctorId: event.target.value })}><option value="">All doctors</option>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.fullName}</option>)}</select></label>
        <label className="text-sm font-medium">Specialisation<select className="mt-1 w-full rounded-lg border p-2" value={filters.specialisationId} onChange={(event) => setFilters({ ...filters, specialisationId: event.target.value })}><option value="">All specialisations</option>{specialisations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className="text-sm font-medium">Date<input className="mt-1 w-full rounded-lg border p-2" type="date" value={filters.date} onChange={(event) => setFilters({ ...filters, date: event.target.value })} /></label>
        <label className="text-sm font-medium">Session type<select className="mt-1 w-full rounded-lg border p-2" value={filters.sessionType} onChange={(event) => setFilters({ ...filters, sessionType: event.target.value })}><option value="">All types</option><option value="PHYSICAL">Physical</option><option value="ONLINE">Online</option></select></label>
      </div>
      <div className="mt-5 grid gap-3">
        {loading && <p className="text-slate-500">Loading available sessions...</p>}
        {!loading && bookableSessions.length === 0 && <p className="rounded-lg bg-slate-50 p-4 text-slate-600">No sessions match the selected filters.</p>}
        {bookableSessions.map((session) => {
          const doctor = doctors.find((item) => item.id === session.doctorId);
          return <label key={session.id} className={`block cursor-pointer rounded-xl border p-4 ${String(session.id) === selectedSession ? "border-teal-600 bg-teal-50" : "border-slate-200"}`}><input className="mr-3" type="radio" name="session" value={session.id} checked={String(session.id) === selectedSession} onChange={(event) => setSelectedSession(event.target.value)} /><span className="font-semibold">{doctor?.fullName || `Doctor #${session.doctorId}`}</span><span className="ml-2 text-sm text-slate-500">{doctor?.specialisationName || ""}</span><div className="mt-1 text-sm text-slate-600">{formatSessionRange(session, timeZone)} · {session.sessionType} · LKR {session.consultationFee}</div><div className="text-xs text-slate-500">Stored in UTC · displayed in your timezone · {session.status} · {Math.max(0, session.maxPatients - (session.nextAppointmentNumber - 1))} places remaining</div></label>;
        })}
      </div>
      <form className="mt-6" onSubmit={submitBooking}>
        <label className="text-sm font-medium">Reason for visit<textarea className="mt-1 min-h-28 w-full rounded-lg border p-3" maxLength={2000} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Briefly describe the reason for your appointment." /></label>
        <button className="mt-4 rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-50" disabled={saving || loading || !patient}>{saving ? "Booking..." : "Confirm appointment"}</button>
      </form>
    </section>
  </PatientShell>;
}
