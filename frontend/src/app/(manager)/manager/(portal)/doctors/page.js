"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { FieldError, FormError, FormSuccess } from "../../../../../components/ui/FormMessages";
import "./doctors.css";

const EMPTY_FORM = {
  userId: "",
  specialisationId: "",
  slmcNumber: "",
  qualifications: "",
  experienceYears: "0",
  consultationFee: "0.00",
  bio: "",
};

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [specialisations, setSpecialisations] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingId, setChangingId] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [doctorRows, specialisationRows] = await Promise.all([
        apiFetch("/doctors"),
        apiFetch("/specialisations"),
      ]);
      setDoctors(Array.isArray(doctorRows) ? doctorRows : []);
      setSpecialisations(Array.isArray(specialisationRows) ? specialisationRows : []);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load doctor profiles."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const specialisationName = useCallback((id) => (
    specialisations.find((item) => item.id === id)?.name || `Specialisation #${id}`
  ), [specialisations]);

  const filteredDoctors = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return doctors.filter((doctor) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && doctor.active) ||
        (statusFilter === "INACTIVE" && !doctor.active);

      const searchable = [
        doctor.id,
        doctor.userId,
        doctor.slmcNumber,
        doctor.qualifications,
        doctor.experienceYears,
        specialisationName(doctor.specialisationId),
      ].join(" ").toLowerCase();

      return matchesStatus && (!keyword || searchable.includes(keyword));
    });
  }, [doctors, search, statusFilter, specialisationName]);

  const activeCount = doctors.filter((doctor) => doctor.active).length;
  const inactiveCount = doctors.length - activeCount;

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
  }

  function editDoctor(doctor) {
    setEditingId(doctor.id);
    setForm({
      userId: String(doctor.userId ?? ""),
      specialisationId: String(doctor.specialisationId ?? ""),
      slmcNumber: doctor.slmcNumber || "",
      qualifications: doctor.qualifications || "",
      experienceYears: String(doctor.experienceYears ?? 0),
      consultationFee: String(doctor.consultationFee ?? "0.00"),
      bio: doctor.bio || "",
    });
    setFieldErrors({});
    setShowForm(true);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveDoctor(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setFieldErrors({});

    const nextErrors = {};
    const userId = Number(form.userId);
    const specialisationId = Number(form.specialisationId);
    const experienceYears = Number(form.experienceYears);
    const consultationFee = Number(form.consultationFee);

    if (!Number.isInteger(userId) || userId <= 0) nextErrors.userId = "Enter a valid active DOCTOR account ID.";
    if (!Number.isInteger(specialisationId) || specialisationId <= 0) nextErrors.specialisationId = "Select a specialisation.";
    if (!form.slmcNumber.trim()) nextErrors.slmcNumber = "SLMC number is required.";
    if (form.slmcNumber.trim().length > 30) nextErrors.slmcNumber = "SLMC number cannot exceed 30 characters.";
    if (!form.qualifications.trim()) nextErrors.qualifications = "Qualifications are required.";
    if (!Number.isInteger(experienceYears) || experienceYears < 0) nextErrors.experienceYears = "Experience must be a whole number of 0 or more.";
    if (!Number.isFinite(consultationFee) || consultationFee < 0 || !/^\d{1,10}(\.\d{1,2})?$/.test(form.consultationFee.trim())) {
      nextErrors.consultationFee = "Enter a valid fee with up to 2 decimal places.";
    }

    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      setError("Please correct the highlighted fields.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        userId,
        specialisationId,
        slmcNumber: form.slmcNumber.trim(),
        qualifications: form.qualifications.trim(),
        experienceYears,
        consultationFee,
        bio: form.bio.trim(),
      };

      const saved = await apiFetch(editingId ? `/doctors/${editingId}` : "/doctors", {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });

      setDoctors((current) => editingId
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [saved, ...current]);

      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setSuccess(`Doctor profile ${editingId ? "updated" : "created"} successfully.`);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to save the doctor profile."));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(doctor) {
    if (changingId !== null) return;
    setError("");
    setSuccess("");
    setChangingId(doctor.id);
    try {
      const updated = await apiFetch(
        `/doctors/${doctor.id}/active?value=${!doctor.active}`,
        { method: "PATCH" }
      );
      setDoctors((current) => current.map((item) => item.id === updated.id ? updated : item));
      setSuccess(`Doctor profile ${updated.active ? "activated" : "deactivated"} successfully.`);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to update the doctor profile status."));
    } finally {
      setChangingId(null);
    }
  }

  return (
    <main className="manager-doctors-page">
      <header className="manager-doctors-header">
        <div>
          <p className="manager-brand">MEDICHANNEL / MANAGER</p>
          <h1>Doctor Management</h1>
          <p>Manage doctor profiles, qualifications, specialisations and consultation fees.</p>
        </div>
        <div className="manager-doctors-header-actions">
          <button type="button" className="doctor-refresh-button" onClick={loadData} disabled={loading}>
            {loading ? "Loading..." : "Refresh"}
          </button>
          <Link href="/manager/dashboard" className="manager-back-button">Back to Dashboard</Link>
        </div>
      </header>

      <section className="doctor-summary" aria-label="Doctor summary">
        <article className="doctor-summary-card">
          <span>Total Doctors</span>
          <strong>{doctors.length}</strong>
        </article>
        <article className="doctor-summary-card">
          <span>Active Doctors</span>
          <strong>{activeCount}</strong>
        </article>
        <article className="doctor-summary-card">
          <span>Inactive Doctors</span>
          <strong>{inactiveCount}</strong>
        </article>
      </section>

      <section className="doctor-management-card">
        <div className="doctor-list-header">
          <div>
            <h2>Doctor Profiles</h2>
            <p>Doctor records are loaded from the MediChannel database.</p>
          </div>
          <button type="button" className="add-doctor-button" onClick={showForm ? closeForm : openCreateForm}>
            {showForm ? "Close Form" : "+ Add Doctor Profile"}
          </button>
        </div>

        <FormError message={error} />
        <FormSuccess message={success} />

        {showForm && (
          <form className="add-doctor-form" onSubmit={saveDoctor}>
            <div className="doctor-form-heading">
              <div>
                <h3>{editingId ? `Edit Doctor #${editingId}` : "Register Doctor Profile"}</h3>
                <p>Link this profile to an existing, active user account with the DOCTOR role.</p>
              </div>
            </div>

            <div className="doctor-form-grid">
              <div className="doctor-field">
                <label htmlFor="doctor-user-id">Doctor User ID *</label>
                <input id="doctor-user-id" name="userId" type="number" min="1" step="1" value={form.userId} onChange={updateField} required disabled={saving} />
                <small>Use the ID of an existing active DOCTOR account.</small>
                <FieldError message={fieldErrors.userId} />
              </div>

              <div className="doctor-field">
                <label htmlFor="doctor-specialisation">Specialisation *</label>
                <select id="doctor-specialisation" name="specialisationId" value={form.specialisationId} onChange={updateField} required disabled={saving}>
                  <option value="">Select specialisation</option>
                  {specialisations.filter((item) => item.active).map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
                <FieldError message={fieldErrors.specialisationId} />
              </div>

              <div className="doctor-field">
                <label htmlFor="doctor-slmc">SLMC Number *</label>
                <input id="doctor-slmc" name="slmcNumber" value={form.slmcNumber} onChange={updateField} maxLength={30} required disabled={saving} />
                <FieldError message={fieldErrors.slmcNumber} />
              </div>

              <div className="doctor-field">
                <label htmlFor="doctor-experience">Experience (years)</label>
                <input id="doctor-experience" name="experienceYears" type="number" min="0" step="1" value={form.experienceYears} onChange={updateField} disabled={saving} />
                <FieldError message={fieldErrors.experienceYears} />
              </div>

              <div className="doctor-field">
                <label htmlFor="doctor-fee">Consultation Fee (LKR)</label>
                <input id="doctor-fee" name="consultationFee" type="number" min="0" step="0.01" value={form.consultationFee} onChange={updateField} disabled={saving} />
                <FieldError message={fieldErrors.consultationFee} />
              </div>

              <div className="doctor-field doctor-field-wide">
                <label htmlFor="doctor-qualifications">Qualifications *</label>
                <textarea id="doctor-qualifications" name="qualifications" value={form.qualifications} onChange={updateField} maxLength={10000} rows={3} required disabled={saving} />
                <FieldError message={fieldErrors.qualifications} />
              </div>

              <div className="doctor-field doctor-field-wide">
                <label htmlFor="doctor-bio">Professional Biography</label>
                <textarea id="doctor-bio" name="bio" value={form.bio} onChange={updateField} maxLength={10000} rows={3} disabled={saving} />
              </div>
            </div>

            <div className="doctor-form-actions">
              <button type="submit" className="save-doctor-button" disabled={saving}>
                {saving ? "Saving..." : editingId ? "Update Doctor Profile" : "Save Doctor Profile"}
              </button>
              <button type="button" className="cancel-doctor-button" onClick={closeForm} disabled={saving}>
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="doctor-filters">
          <label className="doctor-search-label" htmlFor="doctor-search">
            <span className="sr-only">Search doctor profiles</span>
            <input
              id="doctor-search"
              className="doctor-search"
              type="search"
              placeholder="Search ID, user ID, SLMC, qualifications or specialisation..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <label className="doctor-status-filter-label" htmlFor="doctor-status-filter">
            <span className="sr-only">Filter doctor status</span>
            <select id="doctor-status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active only</option>
              <option value="INACTIVE">Inactive only</option>
            </select>
          </label>
        </div>

        <div className="doctor-table-wrapper">
          <table className="doctor-table">
            <thead>
              <tr>
                <th>Doctor</th>
                <th>SLMC Number</th>
                <th>Specialisation</th>
                <th>Qualifications</th>
                <th>Experience</th>
                <th>Fee (LKR)</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="no-doctors">Loading doctor profiles...</td></tr>
              ) : filteredDoctors.length ? (
                filteredDoctors.map((doctor) => (
                  <tr key={doctor.id}>
                    <td>
                      <strong>Doctor #{doctor.id}</strong>
                      <small className="doctor-user-id">Account #{doctor.userId}</small>
                    </td>
                    <td>{doctor.slmcNumber || "â€”"}</td>
                    <td>{specialisationName(doctor.specialisationId)}</td>
                    <td className="doctor-qualifications">{doctor.qualifications || "â€”"}</td>
                    <td>{Number(doctor.experienceYears || 0)} yrs</td>
                    <td>{Number(doctor.consultationFee || 0).toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td>
                      <span className={`doctor-status ${doctor.active ? "active" : "inactive"}`}>
                        {doctor.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <div className="doctor-actions">
                        <button type="button" className="edit-doctor-button" onClick={() => editDoctor(doctor)} disabled={changingId === doctor.id}>Edit</button>
                        <button
                          type="button"
                          className={doctor.active ? "deactivate-doctor-button" : "activate-doctor-button"}
                          onClick={() => toggleActive(doctor)}
                          disabled={changingId !== null}
                        >
                          {changingId === doctor.id ? "Updating..." : doctor.active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={8} className="no-doctors">No doctor profiles match your search.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="doctor-result-count">
          Showing {filteredDoctors.length} of {doctors.length} doctor profiles
        </p>
      </section>
    </main>
  );
}