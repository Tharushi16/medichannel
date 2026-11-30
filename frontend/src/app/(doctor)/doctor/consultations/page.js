"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../lib/api";
import { consultationSchema, validateForm } from "../../../../lib/validation/schemas";
import { FieldError, FormError } from "../../../../components/ui/FormMessages";
import "./consultations.css";

const emptyForm = { patient: "", reason: "", diagnosis: "", notes: "", medication: "", dosage: "", frequency: "", duration: "", instructions: "" };

export default function ConsultationsPage() {
  const [patients, setPatients] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [record, setRecord] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch("/doctor/patients")
      .then(setPatients)
      .catch((requestError) => setError(userApiError(requestError, "Unable to load patients.")))
      .finally(() => setLoading(false));
    const appointmentId = new URLSearchParams(window.location.search).get("appointmentId");
    if (appointmentId) setForm((current) => ({ ...current, patient: appointmentId }));
  }, []);

  function selectedPatient() {
    return patients.find((patient) => String(patient.appointmentId) === String(form.patient));
  }

  function change(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (name === "patient") {
      const patient = patients.find((item) => String(item.appointmentId) === String(value));
      if (patient) setForm((current) => ({ ...current, patient: value, reason: patient.reasonForVisit || "" }));
    }
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = validateForm(consultationSchema, form);
    setFieldErrors(nextErrors); setError(""); setMessage("");
    if (Object.keys(nextErrors).length) return;
    const patient = selectedPatient();
    if (!patient) { setError("Select an appointment before saving the consultation."); return; }
    setSaving(true);
    try {
      const response = await apiFetch(`/doctor/appointments/${patient.appointmentId}/consultation`, {
        method: "PUT",
        body: JSON.stringify({
          diagnosisSummary: form.diagnosis,
          advice: form.instructions || "No additional advice recorded.",
          prescription: `${form.medication}; ${form.dosage}; ${form.frequency}; ${form.duration}`,
          consultationNotes: `${form.reason}\n\n${form.notes}`,
          complete: true
        })
      });
      setRecord(response);
      setMessage("Consultation record saved securely.");
    } catch (requestError) { setError(userApiError(requestError, "Unable to save the consultation record.")); }
    finally { setSaving(false); }
  }

  return (
    <main className="consultation-page">
      <header className="consultation-header"><div><p className="consultation-brand">MEDICHANNEL / DOCTOR</p><h1>Consultation Notes &amp; Prescriptions</h1><p>Save encrypted medical information for an appointment.</p></div><Link href="/doctor/dashboard" className="back-button">Back to Dashboard</Link></header>
      <section className="privacy-notice"><strong>Medical Information Privacy</strong><p>Records are encrypted at rest and can be opened only by the treating doctor or the relevant patient.</p></section>
      <section className="consultation-card"><h2>Consultation Record</h2><p className="section-description">Select an appointment that is currently in consultation.</p>
        <FormError message={error} />{message && <div className="success-message" role="status">{message}</div>}
        <form onSubmit={submit}>
          <div className="form-group"><label htmlFor="patient">Appointment *</label><select id="patient" name="patient" value={form.patient} onChange={change} disabled={loading} required><option value="">{loading ? "Loading appointments…" : "Choose an appointment"}</option>{patients.map((patient) => <option key={patient.appointmentId} value={patient.appointmentId}>#{patient.appointmentNumber} · {patient.name} · {patient.sessionDate} {patient.appointmentTime} · {patient.status}</option>)}</select><FieldError message={fieldErrors.patient} /></div>
          <div className="form-group"><label htmlFor="reason">Reason for Visit *</label><textarea id="reason" name="reason" value={form.reason} onChange={change} maxLength={2000} required /><FieldError message={fieldErrors.reason} /></div>
          <div className="form-group"><label htmlFor="diagnosis">Diagnosis *</label><input id="diagnosis" name="diagnosis" value={form.diagnosis} onChange={change} maxLength={5000} required /><FieldError message={fieldErrors.diagnosis} /></div>
          <div className="form-group"><label htmlFor="notes">Consultation Notes *</label><textarea id="notes" name="notes" value={form.notes} onChange={change} maxLength={10000} required /><FieldError message={fieldErrors.notes} /></div>
          <div className="form-divider" /><h3>Prescription Details</h3>
          <div className="form-group"><label htmlFor="medication">Medication Name *</label><input id="medication" name="medication" value={form.medication} onChange={change} maxLength={500} required /><FieldError message={fieldErrors.medication} /></div>
          <div className="form-row"><div className="form-group"><label htmlFor="dosage">Dosage *</label><input id="dosage" name="dosage" value={form.dosage} onChange={change} maxLength={200} required /><FieldError message={fieldErrors.dosage} /></div><div className="form-group"><label htmlFor="frequency">Frequency *</label><input id="frequency" name="frequency" value={form.frequency} onChange={change} maxLength={200} required /><FieldError message={fieldErrors.frequency} /></div></div>
          <div className="form-group"><label htmlFor="duration">Duration *</label><input id="duration" name="duration" value={form.duration} onChange={change} maxLength={200} required /><FieldError message={fieldErrors.duration} /></div>
          <div className="form-group"><label htmlFor="instructions">Additional Advice</label><textarea id="instructions" name="instructions" value={form.instructions} onChange={change} maxLength={5000} /><FieldError message={fieldErrors.instructions} /></div>
          <button type="submit" className="save-button" disabled={saving}>{saving ? "Saving securely…" : "Save Consultation"}</button>
        </form>
      </section>
      {record && <section className="records-section"><h2>Saved Consultation Record</h2><p className="section-description">Record #{record.id} was saved at {record.completedAt || record.startedAt}.</p></section>}
    </main>
  );
}
