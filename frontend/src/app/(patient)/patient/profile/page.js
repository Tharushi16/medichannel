"use client";

import { useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../lib/api";

/** Reads and saves only the editable fields allowed by the authenticated profile API. */
export default function PatientProfilePage() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ phone: "", address: "", gender: "", timeZone: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/patients/me").then((data) => { if (active) { setProfile(data); setForm({ phone: data.phone || "", address: data.address || "", gender: data.gender || "", timeZone: data.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" }); } }).catch((requestError) => active && setError(userApiError(requestError))).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  async function saveProfile(event) {
    event.preventDefault(); setSaving(true); setMessage(""); setError("");
    try { const updated = await apiFetch("/patients/me", { method: "PUT", body: JSON.stringify(form) }); setProfile(updated); setForm({ phone: updated.phone || "", address: updated.address || "", gender: updated.gender || "", timeZone: updated.timeZone || form.timeZone }); setMessage("Profile updated successfully."); } catch (requestError) { setError(userApiError(requestError)); } finally { setSaving(false); }
  }

  if (loading) return <section className="rounded-2xl border bg-white p-8">Loading profile...</section>;
  return <section className="mx-auto max-w-4xl"><div className="mb-6"><p className="text-sm font-semibold uppercase tracking-widest text-teal-700">My profile</p><h2 className="mt-2 text-3xl font-semibold">Personal information</h2><p className="mt-1 text-slate-500">Identity fields are protected; contact details and display timezone can be updated.</p></div>{error && <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div>}<form onSubmit={saveProfile} className="rounded-2xl border bg-white p-6 shadow-sm"><div className="grid gap-4 md:grid-cols-2"><ReadOnly label="Full name" value={profile?.fullName} /><ReadOnly label="Email" value={profile?.email} /><ReadOnly label="NIC" value={profile?.nic} /><ReadOnly label="Date of birth" value={profile?.dateOfBirth} /><label className="font-semibold">Phone<input required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className="mt-2 w-full rounded-lg border p-3 font-normal" /></label><label className="font-semibold">Gender<select value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })} className="mt-2 w-full rounded-lg border p-3 font-normal"><option value="">Prefer not to say</option><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option><option value="PREFER_NOT_TO_SAY">Prefer not to say</option></select></label><label className="font-semibold md:col-span-2">Address<textarea value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} className="mt-2 min-h-24 w-full rounded-lg border p-3 font-normal" /></label><label className="font-semibold md:col-span-2">Timezone<input required value={form.timeZone} onChange={(event) => setForm({ ...form, timeZone: event.target.value })} className="mt-2 w-full rounded-lg border p-3 font-normal" placeholder="e.g. Asia/Colombo" /><span className="mt-1 block text-sm font-normal text-slate-500">Use an IANA timezone such as Asia/Colombo or Europe/London.</span></label></div>{message && <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-emerald-700">{message}</p>}<button type="submit" disabled={saving} className="mt-6 rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:bg-slate-300">{saving ? "Saving..." : "Save profile"}</button></form></section>;
}

function ReadOnly({ label, value }) {
  return <div><p className="font-semibold">{label}</p><p className="mt-2 rounded-lg bg-slate-100 p-3 text-slate-600">{value || "—"}</p></div>;
}
