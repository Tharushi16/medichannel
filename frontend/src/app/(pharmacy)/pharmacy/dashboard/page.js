"use client";

import { useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../lib/api";
import LogoutButton from "../../../../components/layout/LogoutButton";
import RoleNotifications from "../../../../components/layout/RoleNotifications";

/** Pharmacy workspace backed by completed consultation prescriptions and notification records. */
export default function PharmacyDashboardPage() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    try {
      const [nextPrescriptions, nextNotifications] = await Promise.all([apiFetch("/pharmacy/prescriptions"), apiFetch("/notifications/mine")]);
      setPrescriptions(nextPrescriptions);
      setNotifications(nextNotifications);
    } catch (requestError) { setError(userApiError(requestError, "Unable to load pharmacy prescriptions.")); }
  }

  useEffect(() => { load(); }, []);

  async function dispense(id) {
    try {
      const updated = await apiFetch(`/pharmacy/prescriptions/${id}/dispense`, { method: "PATCH" });
      setPrescriptions((current) => current.map((item) => item.consultationId === updated.consultationId ? updated : item));
      await load();
    } catch (requestError) { setError(userApiError(requestError, "Unable to mark this prescription as dispensed.")); }
  }

  return <main className="min-h-screen bg-slate-50 px-6 py-8 text-slate-900 md:px-12"><header className="mb-8 flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold tracking-[0.25em] text-indigo-700">MEDICHANNEL / PHARMACY</p><h1 className="mt-2 text-3xl font-semibold">Prescription queue</h1><p className="mt-2 text-slate-600">Review completed prescriptions and record dispensing from the database.</p></div><LogoutButton className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-60" /></header>{error && <div className="mb-5 rounded-lg bg-rose-50 p-4 text-rose-700">{error}</div>}<RoleNotifications notifications={notifications} setNotifications={setNotifications} tone="indigo" /><section className="mb-6 grid gap-4 md:grid-cols-3"><div className="rounded-2xl bg-white p-5 shadow-sm"><span className="text-sm text-slate-500">Total prescriptions</span><strong className="mt-2 block text-2xl">{prescriptions.length}</strong></div><div className="rounded-2xl bg-white p-5 shadow-sm"><span className="text-sm text-slate-500">Waiting to dispense</span><strong className="mt-2 block text-2xl text-amber-600">{prescriptions.filter((item) => item.status === "PENDING").length}</strong></div><div className="rounded-2xl bg-white p-5 shadow-sm"><span className="text-sm text-slate-500">Dispensed</span><strong className="mt-2 block text-2xl text-emerald-700">{prescriptions.filter((item) => item.status === "DISPENSED").length}</strong></div></section><section className="rounded-2xl bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">Prescription records</h2><div className="mt-4 space-y-4">{prescriptions.map((item) => <article className="rounded-xl border p-4" key={item.consultationId}><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{item.patientName}</h3><p className="text-sm text-slate-500">Appointment #{item.appointmentId} · Consultation #{item.consultationId}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${item.status === "PENDING" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>{item.status}</span></div><ul className="mt-3 grid gap-2 md:grid-cols-2">{item.medications.map((medicine, index) => <li className="rounded-lg bg-slate-50 p-3 text-sm" key={`${medicine.name}-${index}`}><strong>{medicine.name}</strong><p>{medicine.dosage} · {medicine.frequency} · {medicine.duration}</p></li>)}</ul>{item.status === "PENDING" && <button type="button" className="mt-4 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white" onClick={() => dispense(item.consultationId)}>Mark as dispensed</button>}</article>)}{prescriptions.length === 0 && <p className="rounded-lg bg-slate-50 p-4 text-slate-500">No prescriptions are waiting.</p>}</div></section></main>;
}
