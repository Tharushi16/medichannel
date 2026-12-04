"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { FormError, FormSuccess } from "../../../../../components/ui/FormMessages";
import "./rooms.css";

const emptyForm = { roomName: "", location: "" };

export default function RoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadRooms() {
    setLoading(true);
    try { setRooms(await apiFetch("/rooms")); }
    catch (requestError) { setError(userApiError(requestError, "Unable to load rooms.")); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadRooms(); }, []);

  const filteredRooms = useMemo(() => rooms.filter((room) =>
    `${room.roomName} ${room.location || ""}`.toLowerCase().includes(search.toLowerCase())
  ), [rooms, search]);

  async function saveRoom(event) {
    event.preventDefault(); setError(""); setSuccess("");
    if (!form.roomName.trim()) { setError("Room name is required."); return; }
    try {
      const saved = await apiFetch(editingId ? `/rooms/${editingId}` : "/rooms", {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify({ roomName: form.roomName.trim(), location: form.location.trim(), active: true }),
      });
      setRooms((current) => editingId ? current.map((room) => room.id === saved.id ? saved : room) : [...current, saved]);
      setForm(emptyForm); setEditingId(null); setSuccess("Room saved successfully.");
    } catch (requestError) { setError(userApiError(requestError, "Unable to save the room.")); }
  }

  async function toggleRoom(room) {
    setError(""); setSuccess("");
    try {
      const updated = await apiFetch(`/rooms/${room.id}/active?value=${!room.active}`, { method: "PATCH" });
      setRooms((current) => current.map((item) => item.id === updated.id ? updated : item));
      setSuccess(`Room ${updated.active ? "activated" : "deactivated"}.`);
    } catch (requestError) { setError(userApiError(requestError, "Unable to update the room.")); }
  }

  const activeCount = rooms.filter((room) => room.active).length;

  return <main className="room-page">
    <header className="room-header"><div><p className="room-brand">MEDICHANNEL / MANAGER</p><h1>Room Management</h1><p>Manage real hospital rooms stored in the database.</p></div><Link href="/manager/dashboard" className="room-back-button">Back to Dashboard</Link></header>
    <section className="room-stats"><div className="room-stat-card"><span>Total Rooms</span><strong>{rooms.length}</strong></div><div className="room-stat-card"><span>Active Rooms</span><strong>{activeCount}</strong></div><div className="room-stat-card"><span>Inactive Rooms</span><strong>{rooms.length - activeCount}</strong></div></section>
    <section className="room-panel"><h2>{editingId ? "Edit Room" : "Add New Room"}</h2><FormError message={error} /><FormSuccess message={success} /><form className="room-form" onSubmit={saveRoom}><div className="room-field"><label htmlFor="room-name">Room Name</label><input id="room-name" value={form.roomName} onChange={(event) => setForm({ ...form, roomName: event.target.value })} maxLength={100} required /></div><div className="room-field"><label htmlFor="room-location">Location</label><input id="room-location" value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} maxLength={150} /></div><div className="room-form-actions"><button type="submit" className="room-primary-button">{editingId ? "Update Room" : "Add Room"}</button>{editingId && <button type="button" className="room-cancel-button" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel</button>}</div></form></section>
    <section className="room-panel"><div className="room-list-heading"><div><h2>Rooms List</h2><p>View and manage registered hospital rooms.</p></div><input className="room-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search rooms..." /></div><div className="room-table-wrapper"><table className="room-table"><thead><tr><th>Room</th><th>Location</th><th>Status</th><th>Actions</th></tr></thead><tbody>{loading ? <tr><td colSpan="4" className="room-empty">Loading rooms...</td></tr> : filteredRooms.map((room) => <tr key={room.id}><td><strong>{room.roomName}</strong></td><td>{room.location || "—"}</td><td><span className={`room-status ${room.active ? "available" : "maintenance"}`}>{room.active ? "Active" : "Inactive"}</span></td><td><div className="room-actions"><button className="room-edit" onClick={() => { setEditingId(room.id); setForm({ roomName: room.roomName, location: room.location || "" }); }}>Edit</button><button className="room-delete" onClick={() => toggleRoom(room)}>{room.active ? "Deactivate" : "Activate"}</button></div></td></tr>)}{!loading && filteredRooms.length === 0 && <tr><td colSpan="4" className="room-empty">No rooms found.</td></tr>}</tbody></table></div></section>
  </main>;
}
