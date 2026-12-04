
"use client";

import { useEffect, useState } from "react";
import "./specialisations.css";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { specialisationSchema, validateForm } from "../../../../../lib/validation/schemas";
import { FieldError, FormError, FormSuccess } from "../../../../../components/ui/FormMessages";

export default function SpecialisationsPage() {
  const [specialisations, setSpecialisations] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch("/specialisations")
      .then((items) => setSpecialisations(items.map((item) => ({
        ...item,
        status: item.active ? "Active" : "Inactive"
      }))))
      .catch((requestError) => setError(userApiError(requestError, "Unable to load specialisations.")))
      .finally(() => setLoading(false));
  }, []);

  const activeCount = specialisations.filter(item => item.status === "Active").length;
  const inactiveCount = specialisations.length - activeCount;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const nextErrors = validateForm(specialisationSchema, { name, description });
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const current = specialisations.find((item) => item.id === editingId);
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        active: current?.active ?? true
      };
      const saved = editingId
        ? await apiFetch(`/specialisations/${editingId}`, {
            method: "PUT",
            body: JSON.stringify(payload)
          })
        : await apiFetch("/specialisations", {
            method: "POST",
            body: JSON.stringify(payload)
          });
      const normalized = {
        ...saved,
        status: saved.active ? "Active" : "Inactive"
      };
      setSpecialisations((items) => editingId
        ? items.map((item) => item.id === editingId ? normalized : item)
        : [...items, normalized]);
      setEditingId(null);
      setName("");
      setDescription("");
      setFieldErrors({});
      setSuccess(editingId ? "Specialisation updated successfully." : "Specialisation added successfully.");
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to save the specialisation."));
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(item) {
    setEditingId(item.id);
    setName(item.name);
    setDescription(item.description);
  }

  async function toggleStatus(item) {
    setError("");
    setSuccess("");
    try {
      const saved = await apiFetch(`/specialisations/${item.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: item.name,
          description: item.description,
          active: !item.active
        })
      });
      setSpecialisations((current) => current.map((entry) => entry.id === item.id
        ? { ...saved, status: saved.active ? "Active" : "Inactive" }
        : entry));
      setSuccess(`Specialisation ${item.active ? "deactivated" : "activated"} successfully.`);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to update specialisation status."));
    }
  }

  const filteredItems = specialisations.filter(item =>
    `${item.name} ${item.description}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="specialisation-page">
      <header className="specialisation-header">
        <div>
          <p className="specialisation-brand">MEDICHANNEL / MANAGER</p>
          <h1>Specialisation Management</h1>
          <p>Manage the medical specialisations available in the hospital.</p>
        </div>
        <a href="/manager/dashboard" className="specialisation-back">
          Back to Dashboard
        </a>
      </header>

      <section className="specialisation-stats">
        <div className="specialisation-stat-card">
          <span>Total Specialisations</span>
          <strong>{specialisations.length}</strong>
        </div>
        <div className="specialisation-stat-card">
          <span>Active Specialisations</span>
          <strong>{activeCount}</strong>
        </div>
        <div className="specialisation-stat-card">
          <span>Inactive Specialisations</span>
          <strong>{inactiveCount}</strong>
        </div>
      </section>

      <section className="specialisation-panel">
        <h2>{editingId ? "Edit Specialisation" : "Add New Specialisation"}</h2>
        <FormError message={error} />
        <FormSuccess message={success} />

        <form className="specialisation-form" onSubmit={handleSubmit}>
          <div className="specialisation-field">
            <label htmlFor="specialisation-name">Specialisation Name</label>
            <input
              id="specialisation-name"
              value={name}
              onChange={event => setName(event.target.value)}
              maxLength={100}
              placeholder="e.g. Cardiology"
              required
            />
            <FieldError message={fieldErrors.name} />
          </div>

          <div className="specialisation-field">
            <label htmlFor="specialisation-description">Description</label>
            <input
              id="specialisation-description"
              value={description}
              onChange={event => setDescription(event.target.value)}
              maxLength={5000}
              placeholder="Enter a short description"
            />
            <FieldError message={fieldErrors.description} />
          </div>

          <div className="specialisation-form-actions">
            <button type="submit" className="specialisation-primary-button">
              {saving ? "Saving..." : editingId ? "Update Specialisation" : "Add Specialisation"}
            </button>
            {editingId && (
              <button
                type="button"
                className="specialisation-cancel-button"
                onClick={() => {
                  setEditingId(null);
                  setName("");
                  setDescription("");
                }}
              >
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
            <p>View and manage hospital medical specialisations.</p>
          </div>
          <input
            className="specialisation-search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search specialisations..."
          />
        </div>

        <div className="specialisation-table-wrapper">
          <table className="specialisation-table">
            <thead>
              <tr>
                <th>Specialisation</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4" className="specialisation-empty">Loading specialisations...</td>
                </tr>
              ) : filteredItems.length > 0 ? (
                filteredItems.map(item => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.description || "—"}</td>
                    <td>
                      <span className={`specialisation-status ${item.status.toLowerCase()}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div className="specialisation-actions">
                        <button onClick={() => handleEdit(item)} className="specialisation-edit">
                          Edit
                        </button>
                        <button onClick={() => toggleStatus(item)} className="specialisation-toggle">
                          {item.status === "Active" ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="specialisation-empty">
                    No specialisations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
