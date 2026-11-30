"use client";

import { useEffect, useState } from "react";
import PatientShell from "../../../../components/layout/PatientShell";
import { apiFetch, userApiError } from "../../../../lib/api";

const TIME_ZONES = ["Asia/Colombo", "Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London", "Europe/Berlin", "America/New_York", "America/Los_Angeles", "Australia/Sydney", "UTC"];

/** Loads the encrypted profile through the patient-owned endpoint and keeps identity fields read-only. */
export default function PatientProfilePage() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ phone: "", address: "", gender: "", timeZone: "Asia/Colombo" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/patients/me").then((data) => { setProfile(data); setForm({ phone: data.phone || "", address: data.address || "", gender: data.gender || "", timeZone: data.timeZone || "Asia/Colombo" }); }).catch((requestError) => setError(userApiError(requestError, "Unable to load your profile."))).finally(() => setLoading(false));
  }, []);

  /** Saves only contact details; NIC, date of birth, email, and name remain immutable identity data. */
  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const updated = await apiFetch("/patients/me", { method: "PUT", body: JSON.stringify(form) });
      setProfile(updated);
      setMessage("Your profile was updated successfully.");
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to update your profile."));
    } finally {
      setSaving(false);
    }
  }

  return <PatientShell title="My profile" subtitle="Review your registered details and update your contact information.">
    <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {loading && <p className="text-slate-500">Loading profile...</p>}
      {error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {message && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
      {profile && <form onSubmit={saveProfile} className="grid gap-4 md:grid-cols-2">
        <label className="text-sm font-medium">Full name<input className="mt-1 w-full rounded-lg border bg-slate-50 p-3" value={profile.fullName || ""} readOnly /></label>
        <label className="text-sm font-medium">Email<input className="mt-1 w-full rounded-lg border bg-slate-50 p-3" value={profile.email || ""} readOnly /></label>
        <label className="text-sm font-medium">NIC<input className="mt-1 w-full rounded-lg border bg-slate-50 p-3" value={profile.nic || ""} readOnly /></label>
        <label className="text-sm font-medium">Date of birth<input className="mt-1 w-full rounded-lg border bg-slate-50 p-3" value={profile.dateOfBirth || ""} readOnly /></label>
        <label className="text-sm font-medium">Phone<input className="mt-1 w-full rounded-lg border p-3" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} required /></label>
        <label className="text-sm font-medium">Gender<select className="mt-1 w-full rounded-lg border p-3" value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })}><option value="">Prefer not to say</option><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option><option value="PREFER_NOT_TO_SAY">Prefer not to say</option></select></label>
        <label className="text-sm font-medium">Timezone<select className="mt-1 w-full rounded-lg border p-3" value={form.timeZone} onChange={(event) => setForm({ ...form, timeZone: event.target.value })}>{[...new Set([...TIME_ZONES, form.timeZone])].map((zone) => <option key={zone} value={zone}>{zone}</option>)}</select></label>
        <label className="text-sm font-medium md:col-span-2">Address<textarea className="mt-1 min-h-24 w-full rounded-lg border p-3" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} required /></label>
        <button className="w-fit rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-50" disabled={saving}>{saving ? "Saving..." : "Save contact details"}</button>
      </form>}
    </section>
  </PatientShell>;
}
