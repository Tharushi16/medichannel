"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import "./manager-sessions.css";

const EMPTY_FORM = {
  doctorId: "", roomId: "", sessionDate: "", startTime: "09:00", endTime: "12:00",
  sessionType: "PHYSICAL", maxPatients: "20", minutesPerPatient: "10", consultationFee: "2500.00",
};

function todayLocal() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
function formatDate(value) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-LK", { day: "2-digit", month: "short", year: "numeric" });
}
function formatTime(value) {
  if (!value) return "—";
  const [hour, minute] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date.toLocaleTimeString("en-LK", { hour: "2-digit", minute: "2-digit" });
}
function statusClass(status) {
  if (status === "OPEN" || status === "IN_PROGRESS") return "bg-emerald-50 text-emerald-700";
  if (status === "CANCELLED") return "bg-rose-50 text-rose-700";
  if (status === "COMPLETED") return "bg-slate-100 text-slate-600";
  return "bg-amber-50 text-amber-700";
}

export default function ManagerSessionsPage() {
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [sessionRows, doctorRows, roomRows] = await Promise.all([
        apiFetch("/sessions"), apiFetch("/doctors/public"), apiFetch("/rooms/active"),
      ]);
      setSessions(Array.isArray(sessionRows) ? sessionRows : []);
      setDoctors(Array.isArray(doctorRows) ? doctorRows : []);
      setRooms(Array.isArray(roomRows) ? roomRows : []);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load session management data."));
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { loadData(); }, [loadData]);

  const doctorById = useMemo(() => new Map(doctors.map((doctor) => [Number(doctor.id), doctor])), [doctors]);
  const roomById = useMemo(() => new Map(rooms.map((room) => [Number(room.id), room])), [rooms]);
  const visibleSessions = useMemo(() => sessions
    .filter((session) => filter === "ALL" || session.status === filter)
    .filter((session) => {
      const doctor = doctorById.get(Number(session.doctorId));
      const room = roomById.get(Number(session.roomId));
      const haystack = [session.id, doctor?.fullName, doctor?.specialisationName, room?.roomName,
        session.sessionType, session.status, session.sessionDate].join(" ").toLowerCase();
      return haystack.includes(search.toLowerCase().trim());
    })
    .sort((a, b) => `${a.sessionDate}T${a.startTime}`.localeCompare(`${b.sessionDate}T${b.startTime}`)),
  [sessions, filter, search, doctorById, roomById]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value,
      ...(name === "sessionType" && value === "ONLINE" ? { roomId: "" } : {}),
    }));
  }
  function openCreateForm() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sessionDate: todayLocal(), doctorId: doctors[0]?.id ? String(doctors[0].id) : "" });
    setShowForm(true); setError(""); setSuccess("");
  }
  function openEditForm(session) {
    setEditingId(session.id);
    setForm({ doctorId: String(session.doctorId), roomId: session.roomId ? String(session.roomId) : "",
      sessionDate: session.sessionDate, startTime: String(session.startTime).slice(0, 5),
      endTime: String(session.endTime).slice(0, 5), sessionType: session.sessionType,
      maxPatients: String(session.maxPatients), minutesPerPatient: String(session.minutesPerPatient),
      consultationFee: String(session.consultationFee) });
    setShowForm(true); setError(""); setSuccess(""); window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveSession(event) {
    event.preventDefault(); setError(""); setSuccess("");
    if (!form.doctorId || !form.sessionDate || !form.startTime || !form.endTime) return setError("Please complete the doctor, date and session times.");
    if (form.sessionType === "PHYSICAL" && !form.roomId) return setError("Select a room for a physical session.");
    if (form.endTime <= form.startTime) return setError("End time must be later than start time.");
    if (Number(form.maxPatients) < 1 || Number(form.maxPatients) > 60) return setError("Maximum patients must be between 1 and 60.");
    if (Number(form.minutesPerPatient) < 5 || Number(form.minutesPerPatient) > 30) return setError("Minutes per patient must be between 5 and 30.");
    if (!Number.isFinite(Number(form.consultationFee)) || Number(form.consultationFee) < 0) return setError("Enter a valid consultation fee.");

    const payload = { doctorId: Number(form.doctorId), roomId: form.sessionType === "PHYSICAL" ? Number(form.roomId) : null,
      sessionDate: form.sessionDate, startTime: `${form.startTime}:00`, endTime: `${form.endTime}:00`,
      sessionType: form.sessionType, maxPatients: Number(form.maxPatients),
      minutesPerPatient: Number(form.minutesPerPatient), consultationFee: Number(form.consultationFee) };
    setSaving(true);
    try {
      const saved = await apiFetch(editingId ? `/sessions/${editingId}` : "/sessions", {
        method: editingId ? "PUT" : "POST", body: JSON.stringify(payload),
      });
      setSessions((current) => editingId ? current.map((item) => item.id === saved.id ? saved : item) : [saved, ...current]);
      setShowForm(false); setEditingId(null); setForm(EMPTY_FORM);
      setSuccess(`Session #${saved.id} ${editingId ? "updated" : "created"} successfully.`);
    } catch (requestError) { setError(userApiError(requestError, "Unable to save this session.")); }
    finally { setSaving(false); }
  }

  async function runSessionAction(session, action, extra = "") {
    setError(""); setSuccess(""); setBusyId(session.id);
    try {
      const updated = await apiFetch(`/sessions/${session.id}/${action}${extra}`, { method: "PATCH" });
      setSessions((current) => current.map((item) => item.id === updated.id ? updated : item));
      const labels = { open: "opened", cancel: "cancelled", delay: "delay updated" };
      setSuccess(`Session #${session.id} ${labels[action] || "updated"}.`);
    } catch (requestError) { setError(userApiError(requestError, `Unable to ${action} this session.`)); }
    finally { setBusyId(null); }
  }
  function confirmCancel(session) {
    if (window.confirm(`Cancel session #${session.id}? All active appointments in this session will also be cancelled and affected patients will be notified.`)) runSessionAction(session, "cancel");
  }
  function requestDelay(session) {
    const value = window.prompt("Enter additional delay in minutes (1 or more):", "15");
    if (value === null) return;
    const minutes = Number(value);
    if (!Number.isInteger(minutes) || minutes < 1) { setError("Enter a whole number of delay minutes greater than zero."); return; }
    runSessionAction(session, "delay", `?additionalDelayMinutes=${minutes}`);
  }

  const activeCount = sessions.filter((item) => ["SCHEDULED", "OPEN", "IN_PROGRESS"].includes(item.status)).length;
  const cancelledCount = sessions.filter((item) => item.status === "CANCELLED").length;

  return (
    <main className="manager-sessions-page min-h-screen bg-slate-50 px-4 py-7 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-bold tracking-[0.2em] text-teal-700">MEDICHANNEL / MANAGER</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Session Management</h1><p className="mt-2 text-sm text-slate-600">Create, edit, open, delay and cancel hospital channelling sessions.</p></div>
          <div className="flex gap-2"><Link href="/manager/dashboard" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold">Dashboard</Link><button type="button" onClick={loadData} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold">Refresh</button><button type="button" onClick={openCreateForm} className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-800">+ Create session</button></div>
        </header>
        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Total sessions</p><p className="mt-1 text-3xl font-bold">{sessions.length}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Active / scheduled</p><p className="mt-1 text-3xl font-bold text-teal-700">{activeCount}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Cancelled</p><p className="mt-1 text-3xl font-bold text-rose-700">{cancelledCount}</p></div>
        </section>
        {error && <div role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        {success && <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}

        {showForm && <section className="mt-6 rounded-2xl border border-teal-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3"><div><h2 className="text-xl font-bold">{editingId ? `Edit session #${editingId}` : "Create a session"}</h2><p className="mt-1 text-sm text-slate-500">All times use hospital local time (Asia/Colombo).</p></div><button type="button" onClick={() => setShowForm(false)} className="rounded-lg border px-3 py-2 text-sm font-semibold">Close</button></div>
          <form onSubmit={saveSession} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="grid gap-1.5 text-sm font-semibold">Doctor<select name="doctorId" value={form.doctorId} onChange={updateField} required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option value="">Select doctor</option>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.fullName} · {doctor.specialisationName}</option>)}</select></label>
            <label className="grid gap-1.5 text-sm font-semibold">Session type<select name="sessionType" value={form.sessionType} onChange={updateField} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option value="PHYSICAL">Physical</option><option value="ONLINE">Online</option></select></label>
            {form.sessionType === "PHYSICAL" && <label className="grid gap-1.5 text-sm font-semibold">Room<select name="roomId" value={form.roomId} onChange={updateField} required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option value="">Select room</option>{rooms.map((room) => <option key={room.id} value={room.id}>{room.roomName}{room.location ? ` · ${room.location}` : ""}</option>)}</select></label>}
            <label className="grid gap-1.5 text-sm font-semibold">Session date<input name="sessionDate" type="date" min={todayLocal()} value={form.sessionDate} onChange={updateField} required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
            <label className="grid gap-1.5 text-sm font-semibold">Start time<input name="startTime" type="time" value={form.startTime} onChange={updateField} required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
            <label className="grid gap-1.5 text-sm font-semibold">End time<input name="endTime" type="time" value={form.endTime} onChange={updateField} required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
            <label className="grid gap-1.5 text-sm font-semibold">Maximum patients (1–60)<input name="maxPatients" type="number" min="1" max="60" value={form.maxPatients} onChange={updateField} required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
            <label className="grid gap-1.5 text-sm font-semibold">Minutes per patient (5–30)<input name="minutesPerPatient" type="number" min="5" max="30" value={form.minutesPerPatient} onChange={updateField} required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
            <label className="grid gap-1.5 text-sm font-semibold">Consultation fee (LKR)<input name="consultationFee" type="number" min="0" step="0.01" value={form.consultationFee} onChange={updateField} required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
            <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
              <button
                    disabled={saving}
                    type="submit"
                    className="rounded-xl !bg-green-700 px-5 py-2.5 text-sm font-semibold !text-white hover:!bg-green-800 disabled:opacity-60">
                    {saving ? "Saving..." : editingId ? "Save changes" : "Create session"}
                </button>
                <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }} className="rounded-xl border px-5 py-2.5 text-sm font-semibold">Cancel</button></div>
          </form>
        </section>}

        <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between"><div><h2 className="text-lg font-bold">Hospital schedule</h2><p className="mt-1 text-sm text-slate-500">Session changes are saved to the backend.</p></div><div className="flex flex-col gap-2 sm:flex-row"><input aria-label="Search sessions" type="search" placeholder="Search doctor, room or date…" value={search} onChange={(event) => setSearch(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" /><select aria-label="Filter by status" value={filter} onChange={(event) => setFilter(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="ALL">All statuses</option><option value="SCHEDULED">Scheduled</option><option value="OPEN">Open</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></select></div></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Session / Doctor</th><th className="px-4 py-3">Date & time</th><th className="px-4 py-3">Type / Room</th><th className="px-4 py-3">Capacity</th><th className="px-4 py-3">Fee</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{loading ? <tr><td colSpan="7" className="px-4 py-12 text-center text-slate-500">Loading sessions…</td></tr> : visibleSessions.map((session) => {
              const doctor = doctorById.get(Number(session.doctorId)); const room = roomById.get(Number(session.roomId));
              const canCancel = !["CANCELLED", "COMPLETED"].includes(session.status);
              return <tr key={session.id} className="align-top hover:bg-slate-50/70"><td className="px-4 py-4"><p className="font-bold">#{session.id} · {doctor?.fullName || `Doctor #${session.doctorId}`}</p><p className="mt-1 text-xs text-slate-500">{doctor?.specialisationName || "Doctor session"}</p></td>
                <td className="px-4 py-4"><p className="font-semibold">{formatDate(session.sessionDate)}</p><p className="mt-1 text-xs text-slate-500">{formatTime(session.startTime)} – {formatTime(session.endTime)}</p>{Number(session.delayMinutes) > 0 && <p className="mt-1 text-xs text-amber-700">Delayed {session.delayMinutes} min</p>}</td>
                <td className="px-4 py-4"><p>{session.sessionType === "ONLINE" ? "Online" : "Physical"}</p><p className="mt-1 text-xs text-slate-500">{session.sessionType === "ONLINE" ? "Virtual consultation" : room?.roomName || (session.roomId ? `Room #${session.roomId}` : "Room not assigned")}</p></td>
                <td className="px-4 py-4"><p>{Math.max(0, Number(session.nextAppointmentNumber || 1) - 1)} / {session.maxPatients}</p><p className="mt-1 text-xs text-slate-500">Now serving #{session.nowServingNumber || 0}</p></td>
                <td className="px-4 py-4">LKR {Number(session.consultationFee || 0).toLocaleString("en-LK", { minimumFractionDigits: 2 })}</td><td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${statusClass(session.status)}`}>{String(session.status).replaceAll("_", " ")}</span></td>
                <td className="px-4 py-4"><div className="flex flex-wrap gap-2">{session.status === "SCHEDULED" && <><button disabled={busyId === session.id} onClick={() => openEditForm(session)} className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold">Edit</button><button disabled={busyId === session.id} onClick={() => runSessionAction(session, "open")} className="rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-semibold text-white">Open</button></>}{["SCHEDULED", "OPEN", "IN_PROGRESS"].includes(session.status) && <button disabled={busyId === session.id} onClick={() => requestDelay(session)} className="rounded-lg border border-amber-200 px-2.5 py-1.5 text-xs font-semibold text-amber-800">Delay</button>}{canCancel && <button disabled={busyId === session.id} onClick={() => confirmCancel(session)} className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700">Cancel</button>}{busyId === session.id && <span className="self-center text-xs text-slate-500">Saving…</span>}</div></td></tr>;
            })}{!loading && visibleSessions.length === 0 && <tr><td colSpan="7" className="px-4 py-12 text-center text-slate-500">No sessions match this filter.</td></tr>}</tbody>
          </table></div>
        </section>
        <p className="mt-4 text-xs leading-5 text-slate-500">A physical session requires an active room. An online session must not have a room. The backend validates doctor and room schedule conflicts and enforces session limits.</p>
      </div>
    </main>
  );
}