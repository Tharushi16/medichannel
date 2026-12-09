"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { FieldError, FormError, FormSuccess } from "../../../../../components/ui/FormMessages";
import "./specialisations.css";

const EMPTY_FORM = { name: "", description: "" };

export default function SpecialisationsPage() {
  const [specialisations, setSpecialisations] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingId, setChangingId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadSpecialisations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const items = await apiFetch("/specialisations");
      setSpecialisations(Array.isArray(items) ? items : []);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load specialisations."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSpecialisations();
  }, [loadSpecialisations, refreshKey]);

  const activeCount = specialisations.filter((item) => item.active).length;
  const inactiveCount = specialisations.length - activeCount;

  const filteredItems = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return specialisations.filter((item) => {
      const matchesText = !keyword ||
        `${item.id} ${item.name || ""} ${item.description || ""}`.toLowerCase().includes(keyword);
      const matchesStatus = statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && item.active) ||
        (statusFilter === "INACTIVE" && !item.active);
      return matchesText && matchesStatus;
    });
  }, [specialisations, search, statusFilter]);

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm({ name: item.name || "", description: item.description || "" });
    setFieldErrors({});
    setError("");
    setSuccess("");
  }

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const nextErrors = {};

    if (!form.name.trim()) nextErrors.name = "Specialisation name is required.";
    else if (form.name.trim().length > 100) nextErrors.name = "Name cannot exceed 100 characters.";
    if (form.description.length > 5000) nextErrors.description = "Description cannot exceed 5,000 characters.";

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setError("Please correct the highlighted fields.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
      };
      const saved = await apiFetch(
        editingId ? `/specialisations/${editingId}` : "/specialisations",
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify(payload),
        }
      );

      setSpecialisations((current) => editingId
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [...current, saved].sort((a, b) => a.name.localeCompare(b.name)));

      const wasEditing = Boolean(editingId);
      resetForm();
      setSuccess(wasEditing
        ? "Specialisation updated successfully."
        : "Specialisation created successfully.");
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to save the specialisation."));
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item) {
    if (changingId !== null) return;
    setError("");
    setSuccess("");
    setChangingId(item.id);
    try {
      const saved = await apiFetch(
        `/specialisations/${item.id}/active?value=${!item.active}`,
        { method: "PATCH" }
      );
      setSpecialisations((current) =>
        current.map((entry) => entry.id === saved.id ? saved : entry)
      );
      setSuccess(`Specialisation ${saved.active ? "activated" : "deactivated"} successfully.`);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to update specialisation status."));
    } finally {
      setChangingId(null);
    }
  }

  return (
    <main className="specialisation-page">
      <header className="specialisation-header">
        <div>
          <p className="specialisation-brand">MEDICHANNEL / MANAGER</p>
          <h1>Specialisation Management</h1>
          <p>Manage the medical specialisations available in the hospital.</p>
        </div>
        <div className="specialisation-header-actions">
          <button type="button" className="specialisation-refresh" onClick={() => setRefreshKey((v) => v + 1)} disabled={loading}>
            {loading ? "Loading..." : "Refresh"}
          </button>
          <Link href="/manager/dashboard" className="specialisation-back">Back to Dashboard</Link>
        </div>
      </header>

      <section className="specialisation-stats">
        <article className="specialisation-stat-card">
          <span>Total Specialisations</span>
          <strong>{specialisations.length}</strong>
        </article>
        <article className="specialisation-stat-card">
          <span>Active Specialisations</span>
          <strong>{activeCount}</strong>
        </article>
        <article className="specialisation-stat-card">
          <span>Inactive Specialisations</span>
          <strong>{inactiveCount}</strong>
        </article>
      </section>

      <section className="specialisation-panel">
        <div className="specialisation-panel-heading">
          <div>
            <h2>{editingId ? `Edit Specialisation #${editingId}` : "Add New Specialisation"}</h2>
            <p>Names must be unique. Existing records are updated rather than deleted.</p>
          </div>
        </div>

        <FormError message={error} />
        <FormSuccess message={success} />

        <form className="specialisation-form" onSubmit={handleSubmit}>
          <div className="specialisation-field">
            <label htmlFor="specialisation-name">Specialisation Name *</label>
            <input
              id="specialisation-name"
              name="name"
              value={form.name}
              onChange={updateField}
              maxLength={100}
              placeholder="e.g. Cardiology"
              required
              disabled={saving}
            />
            <FieldError message={fieldErrors.name} />
          </div>

          <div className="specialisation-field">
            <label htmlFor="specialisation-description">Description</label>
            <textarea
              id="specialisation-description"
              name="description"
              value={form.description}
              onChange={updateField}
              maxLength={5000}
              rows={3}
              placeholder="Describe the medical speciality..."
              disabled={saving}
            />
            <FieldError message={fieldErrors.description} />
          </div>

          <div className="specialisation-form-actions">
            <button type="submit" className="specialisation-primary-button" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Update Specialisation" : "Add Specialisation"}
            </button>
            {editingId && (
              <button type="button" className="specialisation-cancel-button" onClick={resetForm} disabled={saving}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="specialisation-panel">
        <div className="specialisation-list-heading">
          <div>
            <h2>Specialisations List</h2>
            <p>Search and manage active or inactive medical specialisations.</p>
          </div>
          <div className="specialisation-filters">
            <input
              className="specialisation-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, description or ID..."
              aria-label="Search specialisations"
            />
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter specialisation status">
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>

        <div className="specialisation-table-wrapper">
          <table className="specialisation-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Specialisation</th>
                <th>Description</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="specialisation-empty">Loading specialisations...</td></tr>
              ) : filteredItems.length ? (
                filteredItems.map((item) => (
                  <tr key={item.id}>
                    <td>#{item.id}</td>
                    <td><strong>{item.name}</strong></td>
                    <td className="specialisation-description-cell">{item.description || "â€”"}</td>
                    <td>
                      <span className={`specialisation-status ${item.active ? "active" : "inactive"}`}>
                        {item.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>{item.createdAt ? new Intl.DateTimeFormat("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium" }).format(new Date(item.createdAt)) : "â€”"}</td>
                    <td>
                      <div className="specialisation-actions">
                        <button type="button" onClick={() => startEdit(item)} className="specialisation-edit" disabled={changingId === item.id}>Edit</button>
                        <button
                          type="button"
                          onClick={() => toggleStatus(item)}
                          className={item.active ? "specialisation-deactivate" : "specialisation-activate"}
                          disabled={changingId !== null}
                        >
                          {changingId === item.id ? "Updating..." : item.active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={6} className="specialisation-empty">No specialisations found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="specialisation-result-count">Showing {filteredItems.length} of {specialisations.length} specialisations</p>
      </section>
    </main>
  );
}