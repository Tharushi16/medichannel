"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PatientShell from "../../components/layout/PatientShell";
import { apiFetch, userApiError } from "../../lib/api";
import { decoratePatientAppointment, readableStatus } from "../../lib/patient";

/** Keeps the legacy appointments route real by using the same patient-owned records as the portal. */
export default function PatientAppointmentsPage() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  /** Refreshes the legacy route from the same persisted appointment source as the patient portal. */
  async function loadAppointments() {
    try {
      const [appointments, sessions, doctors] = await Promise.all([apiFetch("/appointments/mine"), apiFetch("/sessions"), apiFetch("/doctors/public")]);
      setRows(appointments.map((item) => decoratePatientAppointment(item, sessions, doctors)));
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load appointments."));
    }
  }

  useEffect(() => { loadAppointments(); }, []);

  /** Sends cancellation to the server and refreshes the persisted list. */
  async function cancel(id) {
    try {
      await apiFetch(`/appointments/${id}/cancel`, { method: "PATCH" });
      await loadAppointments();
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to cancel this appointment."));
    }
  }

  return <PatientShell title="My appointments" subtitle="Your live appointment records and queue information.">
    {error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    <div className="space-y-4">{rows.length === 0 ? <p className="rounded-2xl bg-white p-5 text-slate-600 shadow-sm">No appointments found.</p> : rows.map((item) => <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-semibold">{item.doctor?.fullName || `Doctor #${item.session?.doctorId}`}</h2><p className="text-sm text-slate-500">{item.session?.sessionDate} · {item.session?.startTime} · #{item.appointmentNumber}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{readableStatus(item.appointmentStatus)}</span></div><div className="mt-4 flex flex-wrap gap-2">{item.appointmentStatus === "BOOKED" && <button className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700" onClick={() => cancel(item.id)}>Cancel</button>}{item.session?.sessionType === "ONLINE" && <Link className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white" href={`/patient/online_consult?appointmentId=${item.id}`}>Online consultation</Link>}</div></article>)}</div>
  </PatientShell>;
}
