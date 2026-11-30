"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../lib/api";
import { FieldError, FormError, FormSuccess } from "../../../../components/ui/FormMessages";
import "./doctors.css";

const emptyForm = {
  userId: "",
  specialisationId: "",
  slmcNumber: "",
  qualifications: "",
  experienceYears: "0",
  consultationFee: "0",
  bio: "",
};

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [specialisations, setSpecialisations] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [doctorRows, specialisationRows] = await Promise.all([
        apiFetch("/doctors"),
        apiFetch("/specialisations"),
      ]);
      setDoctors(doctorRows);
      setSpecialisations(specialisationRows);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load doctors."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  const specialisationName = (id) =>
    specialisations.find((item) => item.id === id)?.name || `Specialisation #${id}`;

  const filteredDoctors = useMemo(() => doctors.filter((doctor) =>
    `${doctor.id} ${doctor.slmcNumber} ${doctor.qualifications} ${specialisationName(doctor.specialisationId)}`
      .toLowerCase().includes(search.toLowerCase())
  ), [doctors, search, specialisations]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function saveDoctor(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!form.userId || !form.specialisationId || !form.slmcNumber || !form.qualifications) {
      setError("User ID, specialisation, SLMC number and qualifications are required.");
      return;
    }
    setFieldErrors({});

    setSaving(true);
    try {
      await apiFetch("/doctors", {
        method: "POST",
        body: JSON.stringify({
          userId: Number(form.userId),
          specialisationId: Number(form.specialisationId),
          slmcNumber: form.slmcNumber.trim(),
          qualifications: form.qualifications.trim(),
          experienceYears: Number(form.experienceYears),
          consultationFee: Number(form.consultationFee),
          bio: form.bio.trim(),
        }),
      });
      setForm(emptyForm);
      setShowForm(false);
      setSuccess("Doctor profile created successfully.");
      await loadData();
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to create the Doctor profile."));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(doctor) {
    setError("");
    setSuccess("");
    try {
      const updated = await apiFetch(`/doctors/${doctor.id}/active?value=${!doctor.active}`, { method: "PATCH" });
      setDoctors((current) => current.map((item) => item.id === updated.id ? updated : item));
      setSuccess(`Doctor profile ${updated.active ? "activated" : "deactivated"}.`);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to update the Doctor profile."));
    }
  }

  const activeCount = doctors.filter((doctor) => doctor.active).length;

  return (
    <main className="manager-doctors-page">
      <header className="manager-doctors-header">
        <div><p className="manager-brand">MEDICHANNEL / MANAGER</p><h1>Doctor Management</h1><p>Manage real Doctor profiles stored in the database.</p></div>
        <Link href="/manager/dashboard" className="manager-back-button">Back to Dashboard</Link>
      </header>

      <section className="doctor-summary">
        <div className="doctor-summary-card"><span>Total Doctors</span><h2>{doctors.length}</h2></div>
        <div className="doctor-summary-card"><span>Active Doctors</span><h2>{activeCount}</h2></div>
        <div className="doctor-summary-card"><span>Inactive Doctors</span><h2>{doctors.length - activeCount}</h2></div>
      </section>

      <section className="doctor-management-card">
        <div className="doctor-list-header"><div><h2>Doctors List</h2><p>Profiles are loaded from PostgreSQL.</p></div><button className="add-doctor-button" onClick={() => setShowForm((value) => !value)}>{showForm ? "Close Form" : "+ Add Doctor Profile"}</button></div>
        <FormError message={error} /><FormSuccess message={success} />

        {showForm && <form className="add-doctor-form" onSubmit={saveDoctor}>
          <h3>Add Doctor Profile</h3>
          <div className="doctor-form-grid">
            <div><label>User ID *</label><input name="userId" type="number" min="1" value={form.userId} onChange={updateField} required /><FieldError message={fieldErrors.userId} /></div>
            <div><label>Specialisation *</label><select name="specialisationId" value={form.specialisationId} onChange={updateField} required><option value="">Select specialisation</option>{specialisations.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
            <div><label>SLMC Number *</label><input name="slmcNumber" value={form.slmcNumber} onChange={updateField} maxLength={30} required /></div>
            <div><label>Experience Years</label><input name="experienceYears" type="number" min="0" value={form.experienceYears} onChange={updateField} /></div>
            <div><label>Consultation Fee</label><input name="consultationFee" type="number" min="0" step="0.01" value={form.consultationFee} onChange={updateField} /></div>
            <div><label>Qualifications *</label><textarea name="qualifications" value={form.qualifications} onChange={updateField} maxLength={10000} required /></div>
            <div><label>Bio</label><textarea name="bio" value={form.bio} onChange={updateField} maxLength={10000} /></div>
          </div>
          <button type="submit" className="save-doctor-button" disabled={saving}>{saving ? "Saving..." : "Save Doctor"}</button>
        </form>}

        <input className="doctor-search" type="search" placeholder="Search by ID, SLMC, qualification or specialisation..." value={search} onChange={(event) => setSearch(event.target.value)} />
        <div className="doctor-table-wrapper"><table className="doctor-table"><thead><tr><th>ID</th><th>SLMC</th><th>Specialisation</th><th>Qualifications</th><th>Fee</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {loading ? <tr><td colSpan="7" className="no-doctors">Loading doctors...</td></tr> : filteredDoctors.map((doctor) => <tr key={doctor.id}><td>#{doctor.id}</td><td>{doctor.slmcNumber}</td><td>{specialisationName(doctor.specialisationId)}</td><td>{doctor.qualifications}</td><td>Rs. {Number(doctor.consultationFee || 0).toLocaleString("en-LK")}</td><td><span className={`doctor-status ${doctor.active ? "active" : "inactive"}`}>{doctor.active ? "Active" : "Inactive"}</span></td><td><button className="status-action-button" onClick={() => toggleActive(doctor)}>{doctor.active ? "Deactivate" : "Activate"}</button></td></tr>)}
          {!loading && filteredDoctors.length === 0 && <tr><td colSpan="7" className="no-doctors">No doctors found.</td></tr>}
        </tbody></table></div>
      </section>
    </main>
  );
}
