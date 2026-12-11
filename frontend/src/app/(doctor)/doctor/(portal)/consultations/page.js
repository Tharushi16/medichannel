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

const emptyForm = {
  patient: "",
  reason: "",
  diagnosis: "",
  notes: "",
  medications: [emptyMedication()],
  noMedication: false,
  instructions: "",
};

// Field lengths match the server-side limits and the existing schema.
const MEDICATION_FIELDS = [
  { name: "name", label: "Medication name", max: 500, wide: true },
  { name: "dosage", label: "Dosage", max: 200 },
  { name: "frequency", label: "Frequency", max: 200 },
  { name: "duration", label: "Duration", max: 200 },
];

function formatTime(value) {
  if (!value) return "just now";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function CharCount({ value = "", max }) {
  const near = value.length > max * 0.9;
  return (
    <span className={`char-count${near ? " char-count-near" : ""}`} aria-hidden="true">
      {value.length}/{max}
    </span>
  );
}

function FieldLabel({ htmlFor, required, count, children }) {
  return (
    <div className="field-label-row">
      <label htmlFor={htmlFor}>
        {children}
        {required && <span className="required-mark" aria-hidden="true"> *</span>}
      </label>
      {count}
    </div>
  );
}

function SectionHeading({ id, step, title, description, action }) {
  return (
    <div className="section-heading">
      <div className="section-heading-text">
        {step && <span className="step-badge" aria-hidden="true">{step}</span>}
        <div>
          <h2 id={id}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export default function ConsultationsPage() {
  const [patients, setPatients] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [record, setRecord] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch("/doctor/patients")
      .then(setPatients)
      .catch((requestError) => setError(userApiError(requestError, "Unable to load patients.")))
      .finally(() => setLoading(false));

    // Opening this page from a session row pre-selects that appointment.
    const appointmentId = new URLSearchParams(window.location.search).get("appointmentId");
    if (appointmentId) setForm((current) => ({ ...current, patient: appointmentId }));
  }, []);

  const selectedPatient = patients.find(
    (patient) => String(patient.appointmentId) === String(form.patient)
  );

  function handleChange(event) {
    const { name, value } = event.target;

    if (name === "patient") {
      const patient = patients.find((item) => String(item.appointmentId) === String(value));
      setForm((current) => ({
        ...current,
        patient: value,
        // Picking an appointment fills in its reason for visit, as before.
        reason: patient ? patient.reasonForVisit || "" : current.reason,
      }));
      return;
    }

    setForm((current) => ({ ...current, [name]: value }));
  }

  // Updates only the chosen medication row, so several medicines can be entered independently.
  function updateMedication(index, field, value) {
    setForm((current) => ({
      ...current,
      medications: current.medications.map((medication, medicationIndex) =>
        medicationIndex === index ? { ...medication, [field]: value } : medication
      ),
    }));
  }

  function addMedication() {
    setForm((current) => ({
      ...current,
      medications: [...current.medications, emptyMedication()],
    }));
  }

  // Always keeps at least one row, so there is a clear place for the next medicine.
  function removeMedication(index) {
    setForm((current) => ({
      ...current,
      medications:
        current.medications.length === 1
          ? current.medications
          : current.medications.filter((_, medicationIndex) => medicationIndex !== index),
    }));
  }

  function toggleNoMedication(checked) {
    setForm((current) => ({
      ...current,
      noMedication: checked,
      medications: checked
        ? []
        : current.medications.length
          ? current.medications
          : [emptyMedication()],
    }));
  }

  function startNewRecord() {
    setForm(emptyForm);
    setRecord(null);
    setFieldErrors({});
    setError("");
  }

  async function submit(event) {
    event.preventDefault();

    const nextErrors = validateForm(consultationSchema, form);
    setFieldErrors(nextErrors);
    setError("");
    if (Object.keys(nextErrors).length) return;

    if (!selectedPatient) {
      setError("Select an appointment before saving the consultation.");
      return;
    }

    setSaving(true);
    try {
      const response = await apiFetch(
        `/doctor/appointments/${selectedPatient.appointmentId}/consultation`,
        {
          method: "PUT",
          body: JSON.stringify({
            diagnosisSummary: form.diagnosis,
            advice: form.instructions || "No additional advice recorded.",
            prescriptions: form.noMedication ? [] : form.medications,
            consultationNotes: `${form.reason}\n\n${form.notes}`,
            complete: true,
          }),
        }
      );
      setRecord(response);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to save the consultation record."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="consultation-page">
      <header className="consultation-header">
        <div>
          <p className="consultation-brand">MediChannel · Doctor</p>
          <h1>Consultation notes &amp; prescriptions</h1>
          <p className="consultation-subtitle">Save the clinical record for an appointment.</p>
        </div>
        <Link href="/doctor/dashboard" className="btn btn-navy">Back to dashboard</Link>
      </header>

      <aside className="privacy-notice">
        <strong>Medical information privacy</strong>
        <p>
          Records are encrypted at rest and can be opened only by the treating doctor or the
          relevant patient.
        </p>
      </aside>

      <FormError message={error} />

      {record ? (
        <section className="saved-card" role="status" aria-live="polite">
          <div className="saved-icon" aria-hidden="true">✓</div>
          <div className="saved-body">
            <h2>Consultation record saved</h2>
            <p>
              Record #{record.id} · saved {formatTime(record.completedAt || record.startedAt)}
            </p>
          </div>
          <div className="saved-actions">
            <button type="button" className="btn btn-secondary" onClick={startNewRecord}>
              New consultation record
            </button>
            <Link href="/doctor/dashboard" className="btn btn-navy">Back to dashboard</Link>
          </div>
        </section>
      ) : (
        <form className="consultation-form" onSubmit={submit}>
          <section className="form-card" aria-labelledby="section-appointment">
            <SectionHeading
              id="section-appointment"
              step="1"
              title="Appointment"
              description="Choose an appointment that is currently in consultation."
            />
            <div className="form-group">
              <label htmlFor="patient">
                Appointment<span className="required-mark" aria-hidden="true"> *</span>
              </label>
              <select
                id="patient"
                name="patient"
                value={form.patient}
                onChange={handleChange}
                disabled={loading}
                required
              >
                <option value="">
                  {loading ? "Loading appointments…" : "Choose an appointment"}
                </option>
                {patients.map((patient) => (
                  <option key={patient.appointmentId} value={patient.appointmentId}>
                    #{patient.appointmentNumber} · {patient.name} · {patient.sessionDate}{" "}
                    {patient.appointmentTime} · {patient.status}
                  </option>
                ))}
              </select>
              <FieldError message={fieldErrors.patient} />
            </div>
          </section>

          <section className="form-card" aria-labelledby="section-clinical">
            <SectionHeading
              id="section-clinical"
              step="2"
              title="Clinical notes"
              description="The reason for the visit fills in from the selected appointment."
            />

            <div className="form-group">
              <FieldLabel
                htmlFor="reason"
                required
                count={<CharCount value={form.reason} max={2000} />}
              >
                Reason for visit
              </FieldLabel>
              <textarea
                id="reason"
                name="reason"
                value={form.reason}
                onChange={handleChange}
                maxLength={2000}
                required
              />
              <FieldError message={fieldErrors.reason} />
            </div>

            <div className="form-group">
              <FieldLabel
                htmlFor="diagnosis"
                required
                count={<CharCount value={form.diagnosis} max={5000} />}
              >
                Diagnosis
              </FieldLabel>
              <input
                id="diagnosis"
                name="diagnosis"
                value={form.diagnosis}
                onChange={handleChange}
                maxLength={5000}
                required
              />
              <FieldError message={fieldErrors.diagnosis} />
            </div>

            <div className="form-group">
              <FieldLabel
                htmlFor="notes"
                required
                count={<CharCount value={form.notes} max={10000} />}
              >
                Consultation notes
              </FieldLabel>
              <textarea
                id="notes"
                name="notes"
                value={form.notes}
                onChange={handleChange}
                maxLength={10000}
                required
              />
              <FieldError message={fieldErrors.notes} />
            </div>
          </section>

          <section className="form-card" aria-labelledby="section-prescription">
            <SectionHeading
              id="section-prescription"
              step="3"
              title="Prescription"
              description="Add medication only when the patient needs a prescription."
              action={
                <button
                  type="button"
                  className="btn btn-secondary btn-small"
                  onClick={addMedication}
                  disabled={form.noMedication}
                >
                  <MessagePlus size={16} strokeWidth={1.8} aria-hidden="true" />
                  Add medication
                </button>
              }
            />

            <label className="checkbox-option">
              <input
                type="checkbox"
                checked={form.noMedication}
                onChange={(event) => toggleNoMedication(event.target.checked)}
              />
              Consultation only — no medication prescribed
            </label>
            <FieldError message={fieldErrors.medications} />

            {form.noMedication ? (
              <p className="rx-empty">No prescription will be saved with this record.</p>
            ) : (
              form.medications.map((medication, index) => (
                <div className="medication-card" key={`medication-${index}`}>
                  <div className="medication-card-header">
                    <strong>Medication {index + 1}</strong>
                    {form.medications.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-small"
                        onClick={() => removeMedication(index)}
                        aria-label={`Remove medication ${index + 1}`}
                      >
                        <MessageMinus size={15} strokeWidth={1.8} aria-hidden="true" />
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="medication-grid">
                    {MEDICATION_FIELDS.map((field) => {
                      const id = `medication-${field.name}-${index}`;
                      return (
                        <div
                          className={`form-group${field.wide ? " form-group-wide" : ""}`}
                          key={field.name}
                        >
                          <FieldLabel
                            htmlFor={id}
                            required
                            count={<CharCount value={medication[field.name]} max={field.max} />}
                          >
                            {field.label}
                          </FieldLabel>
                          <input
                            id={id}
                            name={field.name}
                            value={medication[field.name]}
                            onChange={(event) =>
                              updateMedication(index, field.name, event.target.value)
                            }
                            maxLength={field.max}
                            required
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="form-card" aria-labelledby="section-advice">
            <SectionHeading
              id="section-advice"
              step="4"
              title="Additional advice"
              description="Optional. Saved with the consultation record."
            />
            <div className="form-group">
              <FieldLabel
                htmlFor="instructions"
                count={<CharCount value={form.instructions} max={5000} />}
              >
                Advice
              </FieldLabel>
              <textarea
                id="instructions"
                name="instructions"
                value={form.instructions}
                onChange={handleChange}
                maxLength={5000}
              />
              <FieldError message={fieldErrors.instructions} />
            </div>
          </section>

          <div className="form-footer">
            <p>Saved as a completed record.</p>
            <button type="submit" className="btn btn-primary save-button" disabled={saving}>
              {saving ? "Saving securely…" : "Save consultation"}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
