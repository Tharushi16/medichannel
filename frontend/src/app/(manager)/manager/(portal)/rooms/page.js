"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { FormError, FormSuccess } from "../../../../../components/ui/FormMessages";
import "./rooms.css";

const EMPTY_FORM = { roomName: "", location: "", active: true };

export default function RoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingId, setChangingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch("/rooms");
      setRooms(Array.isArray(result) ? result : []);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load rooms."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const filteredRooms = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return rooms;
    return rooms.filter((room) =>
      `${room.id} ${room.roomName || ""} ${room.location || ""}`
        .toLowerCase()
        .includes(keyword)
    );
  }, [rooms, search]);

  const activeCount = rooms.filter((room) => room.active).length;

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
  }

  function startEdit(room) {
    setEditingId(room.id);
    setForm({
      roomName: room.roomName || "",
      location: room.location || "",
      // Preserve the current database status when editing a room.
      active: Boolean(room.active),
    });
    setError("");
    setSuccess("");
    document.getElementById("room-form-heading")?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }

  async function saveRoom(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const roomName = form.roomName.trim();
    const location = form.location.trim();

    if (!roomName) {
      setError("Room name is required.");
      return;
    }

    setSaving(true);
    try {
      const saved = await apiFetch(
        editingId ? `/rooms/${editingId}` : "/rooms",
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify({
            roomName,
            location,
            active: editingId ? form.active : true,
          }),
        }
      );

      setRooms((current) =>
        editingId
          ? current.map((room) => (room.id === saved.id ? saved : room))
          : [...current, saved].sort((a, b) =>
              String(a.roomName).localeCompare(String(b.roomName))
            )
      );

      resetForm();
      setSuccess(editingId ? "Room updated successfully." : "Room created successfully.");
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to save the room."));
    } finally {
      setSaving(false);
    }
  }

  async function toggleRoom(room) {
    setError("");
    setSuccess("");
    setChangingId(room.id);

    try {
      const nextActive = !room.active;
      const updated = await apiFetch(
        `/rooms/${room.id}/active?value=${nextActive}`,
        { method: "PATCH" }
      );
      setRooms((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );

      if (editingId === room.id) {
        setForm((current) => ({ ...current, active: Boolean(updated.active) }));
      }

      setSuccess(`Room ${updated.active ? "activated" : "deactivated"} successfully.`);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to update the room status."));
    } finally {
      setChangingId(null);
    }
  }

  return (
    <main className="room-page">
      <header className="room-header">
        <div>
          <p className="room-brand">MEDICHANNEL / MANAGER</p>
          <h1>Room Management</h1>
          <p>Manage hospital rooms and their availability.</p>
        </div>
        <div className="room-header-actions">
          <button
            type="button"
            className="room-refresh-button"
            onClick={loadRooms}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
          <Link href="/manager/dashboard" className="room-back-button">
            Back to Dashboard
          </Link>
        </div>
      </header>

      <section className="room-stats" aria-label="Room summary">
        <article className="room-stat-card">
          <span>Total Rooms</span>
          <strong>{rooms.length}</strong>
        </article>
        <article className="room-stat-card">
          <span>Active Rooms</span>
          <strong>{activeCount}</strong>
        </article>
        <article className="room-stat-card">
          <span>Inactive Rooms</span>
          <strong>{rooms.length - activeCount}</strong>
        </article>
      </section>

      <section className="room-panel" aria-labelledby="room-form-heading">
        <div className="room-panel-heading">
          <div>
            <h2 id="room-form-heading">{editingId ? "Edit Room" : "Add New Room"}</h2>
            <p>{editingId ? "Update the room details and preserve its current status." : "Register a room for hospital sessions."}</p>
          </div>
        </div>

        <FormError message={error} />
        <FormSuccess message={success} />

        <form className="room-form" onSubmit={saveRoom}>
          <div className="room-field">
            <label htmlFor="room-name">Room Name *</label>
            <input
              id="room-name"
              value={form.roomName}
              onChange={(event) =>
                setForm((current) => ({ ...current, roomName: event.target.value }))
              }
              maxLength={100}
              placeholder="e.g. Consultation Room 01"
              required
              disabled={saving}
            />
          </div>

          <div className="room-field">
            <label htmlFor="room-location">Location</label>
            <input
              id="room-location"
              value={form.location}
              onChange={(event) =>
                setForm((current) => ({ ...current, location: event.target.value }))
              }
              maxLength={150}
              placeholder="e.g. Ground Floor, East Wing"
              disabled={saving}
            />
          </div>

          {editingId && (
            <div className="room-field">
              <label htmlFor="room-active">Room Status</label>
              <select
                id="room-active"
                value={form.active ? "true" : "false"}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    active: event.target.value === "true",
                  }))
                }
                disabled={saving}
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          )}

          <div className="room-form-actions">
            <button type="submit" className="room-primary-button" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Update Room" : "Add Room"}
            </button>
            {editingId && (
              <button
                type="button"
                className="room-cancel-button"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="room-panel">
        <div className="room-list-heading">
          <div>
            <h2>Rooms List</h2>
            <p>Search, edit, activate or deactivate registered rooms.</p>
          </div>
          <label className="room-search-label" htmlFor="room-search">
            <span className="sr-only">Search rooms</span>
            <input
              id="room-search"
              className="room-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by room, location or ID..."
            />
          </label>
        </div>

        <div className="room-table-wrapper">
          <table className="room-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Room</th>
                <th>Location</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="room-empty">Loading rooms...</td></tr>
              ) : filteredRooms.length ? (
                filteredRooms.map((room) => (
                  <tr key={room.id}>
                    <td>#{room.id}</td>
                    <td><strong>{room.roomName}</strong></td>
                    <td>{room.location || "â€”"}</td>
                    <td>
                      <span className={`room-status ${room.active ? "active" : "inactive"}`}>
                        {room.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <div className="room-actions">
                        <button
                          type="button"
                          className="room-edit"
                          onClick={() => startEdit(room)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={room.active ? "room-deactivate" : "room-activate"}
                          onClick={() => toggleRoom(room)}
                          disabled={changingId === room.id}
                        >
                          {changingId === room.id
                            ? "Updating..."
                            : room.active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={5} className="room-empty">No rooms found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}