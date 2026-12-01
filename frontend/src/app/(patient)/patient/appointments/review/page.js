"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, userApiError } from "../../../../../lib/api";

function PrescriptionList({ prescriptions, legacyPrescription }) {
  if (prescriptions?.length) {
    return <ul className="mt-1 list-disc space-y-1 rounded-lg bg-slate-50 p-3 pl-8 text-sm text-slate-600">{prescriptions.map((item, index) => <li key={`${item.name}-${index}`}><span className="font-semibold">{item.name}</span> — {item.dosage}, {item.frequency}, {item.duration}</li>)}</ul>;
  }
  return <span>{legacyPrescription || "Not recorded"}</span>;
}

/** Reads a completed consultation from the ownership-protected API for printing or review. */
export default function ConsultationReviewPage() {
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("appointmentId");
    if (!id) {
      setError("No appointment was selected.");
      return;
    }
    apiFetch(`/consultations/appointment/${id}`)
      .then(setRecord)
      .catch((requestError) => setError(userApiError(requestError, "The consultation summary is not available.")));
  }, []);

  /** Uses the browser print dialog so no medical record is downloaded to an uncontrolled server. */
  function printSummary() {
    window.print();
  }

  return (
    <section className="mx-auto max-w-4xl"><header className="mb-6"><p className="text-sm font-semibold uppercase tracking-widest text-teal-700">MediChannel / Patient</p><h1 className="mt-2 text-3xl font-semibold">Consultation summary</h1><p className="mt-1 text-slate-500">Read or print your completed consultation record.</p></header>
      {error && <p className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
      {record && (
        <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wide text-teal-700">Appointment #{record.appointmentId}</p>
              <h2 className="mt-1 text-xl font-semibold">Completed consultation</h2>
            </div>
            <button type="button" onClick={printSummary} className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white">
              Print summary
            </button>
          </div>
          <dl className="mt-6 grid gap-5">
            {[['Diagnosis', record.diagnosisSummary], ['Advice', record.advice], ['Consultation notes', record.consultationNotes]].map(([label, value]) => (
              <div key={label}>
                <dt className="font-semibold text-slate-700">{label}</dt>
                <dd className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{value || 'Not recorded'}</dd>
              </div>
            ))}
            <div>
              <dt className="font-semibold text-slate-700">Prescriptions</dt>
              <dd><PrescriptionList prescriptions={record.prescriptions} legacyPrescription={record.prescription} /></dd>
            </div>
          </dl>
          <Link href="/patient/appointments/appointments_history" className="mt-6 inline-block text-sm font-semibold text-teal-700">
            Back to appointments
          </Link>
        </section>
      )}
    </section>
  );
}
