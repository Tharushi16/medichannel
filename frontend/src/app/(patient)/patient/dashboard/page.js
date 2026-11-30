"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PatientShell, { usePatientTimeZone } from "../../../../components/layout/PatientShell";
import { apiFetch, userApiError } from "../../../../lib/api";
import { decoratePatientAppointment, readableStatus, formatSessionRange } from "../../../../lib/patient";

/** Builds the patient dashboard from the authenticated account and current appointment records. */
export default function PatientDashboardPage() {
  const [user, setUser] = useState(null);
  const [nextAppointment, setNextAppointment] = useState(null);
  const [counts, setCounts] = useState({ upcoming: 0, completed: 0, cancelled: 0 });
  const [error, setError] = useState("");
  const timeZone = usePatientTimeZone();

  useEffect(() => {
    Promise.all([apiFetch("/auth/me"), apiFetch("/appointments/mine"), apiFetch("/sessions"), apiFetch("/doctors/public")]).then(([account, appointments, sessions, doctors]) => {
      setUser(account);
      const rows = appointments.map((item) => decoratePatientAppointment(item, sessions, doctors));
      const upcoming = rows.filter((item) => ["BOOKED", "ARRIVED", "IN_CONSULTATION"].includes(item.appointmentStatus));
      setCounts({ upcoming: upcoming.length, completed: rows.filter((item) => item.appointmentStatus === "COMPLETED").length, cancelled: rows.filter((item) => item.appointmentStatus === "CANCELLED").length });
      setNextAppointment(upcoming.sort((a, b) => String(a.estimatedAt).localeCompare(String(b.estimatedAt)))[0] || null);
    }).catch((requestError) => setError(userApiError(requestError, "Unable to load your dashboard.")));
  }, []);

  return <PatientShell title={user ? `Good to see you, ${user.fullName}` : "Patient dashboard"} subtitle="Manage your care journey from one place.">
    {error && <p className="mb-5 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    <section className="grid gap-4 sm:grid-cols-3"><Link href="/patient/appointments/appointments_history" className="rounded-2xl border bg-white p-5 shadow-sm hover:border-teal-500"><span className="text-sm text-slate-500">Upcoming appointments</span><strong className="mt-2 block text-3xl text-teal-700">{counts.upcoming}</strong></Link><Link href="/patient/appointments/appointments_history" className="rounded-2xl border bg-white p-5 shadow-sm hover:border-teal-500"><span className="text-sm text-slate-500">Completed visits</span><strong className="mt-2 block text-3xl text-teal-700">{counts.completed}</strong></Link><Link href="/patient/appointments/appointments_history" className="rounded-2xl border bg-white p-5 shadow-sm hover:border-teal-500"><span className="text-sm text-slate-500">Cancelled appointments</span><strong className="mt-2 block text-3xl text-teal-700">{counts.cancelled}</strong></Link></section>
    <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">Next appointment</h2>{nextAppointment ? <div className="mt-3 rounded-xl bg-teal-50 p-4"><p className="font-semibold">{nextAppointment.doctor?.fullName || `Doctor #${nextAppointment.session?.doctorId}`}</p><p className="text-sm text-slate-600">{formatSessionRange(nextAppointment.session, timeZone)} · {nextAppointment.session?.sessionType}</p><p className="mt-1 text-sm text-slate-600">Queue number #{nextAppointment.appointmentNumber} · {readableStatus(nextAppointment.appointmentStatus)}</p><Link href="/patient/appointments/appointments_history" className="mt-3 inline-block rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">View appointments</Link></div> : <div className="mt-3 rounded-xl bg-slate-50 p-4 text-slate-600">You have no upcoming appointments. <Link className="font-semibold text-teal-700" href="/patient/appointments/book_appointment">Book one now</Link>.</div>}</section>
  </PatientShell>;
}
