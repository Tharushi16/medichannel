"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, userApiError } from "../../../../lib/api";
import { formatPatientDate, formatSessionRange, readableStatus } from "../../../../lib/patient";

/** Loads the authenticated patient's account, appointments, schedule and alerts for the dashboard. */
export default function PatientDashboardPage() {
  const [profile, setProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      const [profileData, appointmentData, sessionData, doctorData, notificationData] = await Promise.all([apiFetch("/patients/me"), apiFetch("/appointments/mine"), apiFetch("/sessions"), apiFetch("/doctors/public"), apiFetch("/notifications/mine")]);
      setProfile(profileData); setAppointments(appointmentData || []); setSessions(sessionData || []); setDoctors(doctorData || []); setNotifications(notificationData || []); setError("");
    } catch (requestError) { setError(userApiError(requestError)); }
  }, []);
  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const records = useMemo(() => appointments.map((appointment) => { const session = sessions.find((item) => item.id === appointment.sessionId); const doctor = doctors.find((item) => item.id === session?.doctorId); return { appointment, session, doctor }; }).sort((left, right) => String(left.session?.startAt || "").localeCompare(String(right.session?.startAt || ""))), [appointments, sessions, doctors]);
  const upcoming = records.filter(({ appointment }) => ["BOOKED", "ARRIVED", "IN_CONSULTATION"].includes(appointment.appointmentStatus));
  const completed = appointments.filter((appointment) => appointment.appointmentStatus === "COMPLETED").length;
  const cancelled = appointments.filter((appointment) => appointment.appointmentStatus === "CANCELLED").length;
  const next = upcoming[0];

  async function cancelAppointment(id) {
    try { await apiFetch(`/appointments/${id}/cancel`, { method: "PATCH" }); await loadDashboard(); } catch (requestError) { setError(userApiError(requestError)); }
  }

  return <section className="mx-auto max-w-6xl"><div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-widest text-teal-700">Patient portal</p><h2 className="mt-2 text-3xl font-semibold">Welcome back{profile?.fullName ? `, ${profile.fullName}` : ""}</h2><p className="mt-1 text-slate-500">Your appointments, queue position and care updates in one place.</p></div><Link href="/patient/appointments/book_appointment" className="rounded-lg bg-teal-700 px-4 py-3 font-semibold text-white">Book appointment</Link></div>{error && <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div>}<div className="grid gap-4 md:grid-cols-4"><div className="rounded-2xl border bg-white p-5"><p className="text-sm text-slate-500">Upcoming</p><p className="mt-2 text-3xl font-bold">{upcoming.length}</p><Link href="/patient/appointments/appointments_history" className="mt-3 inline-block text-sm font-semibold text-teal-700">View bookings</Link></div><div className="rounded-2xl border bg-white p-5"><p className="text-sm text-slate-500">Completed visits</p><p className="mt-2 text-3xl font-bold">{completed}</p><Link href="/patient/feedback" className="mt-3 inline-block text-sm font-semibold text-teal-700">Leave feedback</Link></div><div className="rounded-2xl border bg-white p-5"><p className="text-sm text-slate-500">Cancelled</p><p className="mt-2 text-3xl font-bold">{cancelled}</p><Link href="/patient/appointments/appointments_history" className="mt-3 inline-block text-sm font-semibold text-teal-700">View history</Link></div><div className="rounded-2xl border bg-white p-5"><p className="text-sm text-slate-500">Unread updates</p><p className="mt-2 text-3xl font-bold">{notifications.filter((item) => !item.read).length}</p><Link href="/patient/feedback" className="mt-3 inline-block text-sm font-semibold text-teal-700">View alerts</Link></div></div><section className="mt-6 rounded-2xl border bg-white p-6 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-xl font-semibold">Next appointment</h3><p className="mt-1 text-slate-500">Live details from your saved booking.</p></div>{next && <Link href={`/patient/queue?appointmentId=${next.appointment.id}`} className="rounded-lg border px-4 py-2 font-semibold">Track queue</Link>}</div>{!next ? <div className="mt-5 rounded-xl bg-slate-50 p-5 text-slate-600">You have no upcoming appointments. <Link href="/patient/appointments/book_appointment" className="font-semibold text-teal-700">Book one now.</Link></div> : <div className="mt-5 rounded-xl bg-slate-50 p-5"><div className="flex flex-wrap justify-between gap-4"><div><p className="text-sm font-semibold text-teal-700">{next.doctor?.specialisationName || "Consultation"}</p><h4 className="mt-1 text-xl font-semibold">{next.doctor?.fullName || "Doctor"}</h4><p className="mt-2 text-slate-600">{formatSessionRange(next.session, profile?.timeZone)}</p></div><div className="text-right"><p className="text-2xl font-bold text-teal-700">#{next.appointment.appointmentNumber}</p><p className="text-sm text-slate-500">{readableStatus(next.appointment.appointmentStatus)} · {readableStatus(next.appointment.paymentStatus)}</p></div></div><p className="mt-3 text-sm text-slate-500">Estimated: {formatPatientDate(next.appointment.estimatedAt, { dateStyle: "medium", timeStyle: "short" }, profile?.timeZone)}</p><div className="mt-4 flex flex-wrap gap-3">{next.appointment.paymentStatus === "PENDING" && <button type="button" onClick={() => cancelAppointment(next.appointment.id)} className="rounded-lg border border-rose-200 px-4 py-2 font-semibold text-rose-700">Cancel appointment</button>}{next.appointment.paymentStatus !== "PENDING" && <p className="rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-800">Paid appointments require staff cancellation/refund handling.</p>}{next.session?.sessionType === "ONLINE" && <Link href={`/patient/online_consult?appointmentId=${next.appointment.id}`} className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">Open online consultation</Link>}</div></div>}</section></section>;
}
