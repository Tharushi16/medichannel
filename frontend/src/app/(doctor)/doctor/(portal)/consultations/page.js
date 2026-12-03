"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import {
  consultationSchema,
  validateForm,
} from "../../../../../lib/validation/schemas";
import {
  FieldError,
  FormError,
} from "../../../../../components/ui/FormMessages";
import { MessageMinus, MessagePlus } from "@deemlol/next-icons";
import "./consultations.css";

const emptyMedication = () => ({ name: "", dosage: "", frequency: "", duration: "" });
const emptyForm = { patient: "", reason: "", diagnosis: "", notes: "", medications: [emptyMedication()], noMedication: false, instructions: "" };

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

  function changeMedication(index, event) {
    // Updates only the selected medication row so multiple medicines can be entered independently.
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      medications: current.medications.map((medication, medicationIndex) => medicationIndex === index ? { ...medication, [name]: value } : medication)
    }));
  }

  function addMedication() {
    // Adds a blank medication row for prescriptions containing more than one medicine.
    setForm((current) => ({ ...current, medications: [...current.medications, emptyMedication()] }));
  }

  function removeMedication(index) {
    // Retains one blank row so the form always has a clear place for the next medicine.
    setForm((current) => ({ ...current, medications: current.medications.length === 1 ? current.medications : current.medications.filter((_, medicationIndex) => medicationIndex !== index) }));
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
          prescriptions: form.noMedication ? [] : form.medications,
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
          <div className="form-divider" /><div className="prescription-heading"><div><h3>Prescription Details</h3><p>Add medication only when the patient needs a prescription.</p></div><button type="button" className="add-medication-button" onClick={addMedication} disabled={form.noMedication}><MessagePlus size={18} strokeWidth={1.8} /> Add medication</button></div>
          <label className="consultation-only-option"><input type="checkbox" checked={form.noMedication} onChange={(event) => setForm((current) => ({ ...current, noMedication: event.target.checked, medications: event.target.checked ? [] : (current.medications.length ? current.medications : [emptyMedication()]) }))} /> Consultation only — no medication prescribed</label>
          <FieldError message={fieldErrors.medications} />
          {!form.noMedication && form.medications.map((medication, index) => <div className="medication-card" key={`medication-${index}`}><div className="medication-card-header"><strong>Medication {index + 1}</strong>{form.medications.length > 1 && <button type="button" className="remove-medication-button" onClick={() => removeMedication(index)} aria-label={`Remove medication ${index + 1}`}><MessageMinus size={17} strokeWidth={1.8} /> Remove</button>}</div><div className="form-group"><label htmlFor={`medication-name-${index}`}>Medication Name *</label><input id={`medication-name-${index}`} name="name" value={medication.name} onChange={(event) => changeMedication(index, event)} maxLength={500} required /></div><div className="form-row"><div className="form-group"><label htmlFor={`medication-dosage-${index}`}>Dosage *</label><input id={`medication-dosage-${index}`} name="dosage" value={medication.dosage} onChange={(event) => changeMedication(index, event)} maxLength={200} required /></div><div className="form-group"><label htmlFor={`medication-frequency-${index}`}>Frequency *</label><input id={`medication-frequency-${index}`} name="frequency" value={medication.frequency} onChange={(event) => changeMedication(index, event)} maxLength={200} required /></div></div><div className="form-group"><label htmlFor={`medication-duration-${index}`}>Duration *</label><input id={`medication-duration-${index}`} name="duration" value={medication.duration} onChange={(event) => changeMedication(index, event)} maxLength={200} required /></div></div>)}
          <div className="form-group"><label htmlFor="instructions">Additional Advice</label><textarea id="instructions" name="instructions" value={form.instructions} onChange={change} maxLength={5000} /><FieldError message={fieldErrors.instructions} /></div>
          <button type="submit" className="save-button" disabled={saving}>{saving ? "Saving securely…" : "Save Consultation"}</button>
        </form>
      </section>
      {record && <section className="records-section"><h2>Saved Consultation Record</h2><p className="section-description">Record #{record.id} was saved at {record.completedAt || record.startedAt}.</p></section>}
    </main>
  );
}
