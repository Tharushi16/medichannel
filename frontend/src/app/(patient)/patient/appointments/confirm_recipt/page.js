"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PatientShell, { usePatientTimeZone } from "../../../../../components/layout/PatientShell";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { formatPatientDate } from "../../../../../lib/patient";

/** Shows the persisted booking receipt instead of a locally generated reference number. */
export default function AppointmentReceiptPage() {
  const [appointment, setAppointment] = useState(null);
  const [session, setSession] = useState(null);
  const [doctor, setDoctor] = useState(null);
  const [error, setError] = useState("");
  const timeZone = usePatientTimeZone();

  useEffect(() => {
    const id = typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("appointmentId");
    if (!id) { setError("No appointment was selected."); return; }
    Promise.all([apiFetch(`/appointments/${id}`), apiFetch("/sessions"), apiFetch("/doctors/public")]).then(([item, sessions, doctors]) => {
      setAppointment(item);
      const selectedSession = sessions.find((value) => value.id === item.sessionId);
      setSession(selectedSession);
      setDoctor(doctors.find((value) => value.id === selectedSession?.doctorId));
    }).catch((requestError) => setError(userApiError(requestError, "Unable to load the appointment receipt.")));
  }, []);

  return <PatientShell title="Appointment confirmed" subtitle="Keep this receipt for your appointment details.">
    {error && <p className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
    {appointment && <section className="max-w-2xl rounded-2xl border border-emerald-200 bg-emerald-50 p-6"><p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">Booking successful</p><h2 className="mt-2 text-2xl font-semibold">Appointment #{appointment.appointmentNumber}</h2><dl className="mt-5 grid gap-3 text-sm"><div><dt className="font-semibold">Doctor</dt><dd>{doctor?.fullName || `Doctor #${session?.doctorId}`}</dd></div><div><dt className="font-semibold">Session</dt><dd>{session?.sessionDate} · {session?.startTime}–{session?.endTime} · {session?.sessionType}</dd></div><div><dt className="font-semibold">Estimated time</dt><dd>{formatPatientDate(appointment.estimatedAt, { dateStyle: "medium", timeStyle: "short" }, timeZone)}</dd></div><div><dt className="font-semibold">Payment</dt><dd>{appointment.paymentStatus}</dd></div></dl><div className="mt-6 flex flex-wrap gap-3"><Link href="/patient/appointments/appointments_history" className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">View my appointments</Link><Link href="/patient/dashboard" className="rounded-lg border border-emerald-300 px-4 py-2 font-semibold text-emerald-800">Back to dashboard</Link></div></section>}
  </PatientShell>;
}
