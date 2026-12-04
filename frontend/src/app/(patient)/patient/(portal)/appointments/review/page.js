
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, userApiError } from "../../../../../../lib/api";

function PrescriptionList({ prescriptions, legacyPrescription }) {
  if (prescriptions?.length) {
    return (
      <ul className="mt-2 list-disc space-y-2 rounded-lg bg-slate-50 p-4 pl-8 text-sm text-slate-700 print:bg-white print:p-0">
        {prescriptions.map((item, index) => (
          <li key={`${item.name}-${index}`}>
            <span className="font-semibold">{item.name}</span>
            {" — "}
            {item.dosage || "Dosage not recorded"},{" "}
            {item.frequency || "Frequency not recorded"},{" "}
            {item.duration || "Duration not recorded"}
          </li>
        ))}
      </ul>
    );
  }

  return <span>{legacyPrescription || "Not recorded"}</span>;
}

/** Reads a completed consultation from the ownership-protected API for printing or review. */
export default function ConsultationReviewPage() {
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadConsultation() {
      const id = new URLSearchParams(window.location.search).get(
        "appointmentId"
      );

      if (!id) {
        if (active) {
          setError("No appointment was selected.");
          setLoading(false);
        }
        return;
      }

      try {
        const data = await apiFetch(`/consultations/appointment/${id}`);

        if (active) {
          setRecord(data);
        }
      } catch (requestError) {
        if (active) {
          setError(
            userApiError(
              requestError,
              "The consultation summary is not available."
            )
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadConsultation();

    return () => {
      active = false;
    };
  }, []);

  /** Opens the browser print dialog. */
  function printSummary() {
    window.print();
  }

  return (
    <section className="mx-auto max-w-4xl print:max-w-full print:text-black">
      {/* Header */}
      <header className="mb-6 print:hidden">
        <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
          MediChannel / Patient
        </p>

        <h1 className="mt-2 text-3xl font-semibold text-slate-900">
          Consultation summary
        </h1>

        <p className="mt-1 text-slate-500">
          Read or print your completed consultation record.
        </p>
      </header>

      {/* Loading */}
      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-500 shadow-sm">
          Loading consultation summary...
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700"
        >
          <p>{error}</p>

          <Link
            href="/patient/appointments/appointments_history"
            className="mt-3 inline-block font-semibold underline"
          >
            Back to appointments
          </Link>
        </div>
      )}

      {/* Consultation record */}
      {record && !loading && (
        <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm print:max-w-full print:rounded-none print:border-0 print:p-0 print:shadow-none">
          {/* Record header */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-5 print:border-black">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-700 print:text-black">
                Appointment #{record.appointmentId}
              </p>

              <h2 className="mt-1 text-xl font-semibold text-slate-900">
                Completed consultation
              </h2>
            </div>

            <button
              type="button"
              onClick={printSummary}
              className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 print:hidden"
            >
              Print summary
            </button>
          </div>

          {/* Medical details */}
          <dl className="mt-6 space-y-5">
            {[
              ["Diagnosis", record.diagnosisSummary],
              ["Advice", record.advice],
              ["Consultation notes", record.consultationNotes],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="font-semibold text-slate-800">
                  {label}
                </dt>

                <dd className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-700 print:bg-white print:p-0 print:text-black">
                  {value || "Not recorded"}
                </dd>
              </div>
            ))}

            {/* Prescriptions */}
            <div>
              <dt className="font-semibold text-slate-800">
                Prescriptions
              </dt>

              <dd className="mt-2">
                <PrescriptionList
                  prescriptions={record.prescriptions}
                  legacyPrescription={record.prescription}
                />
              </dd>
            </div>
          </dl>

          {/* Navigation */}
          <div className="mt-6 border-t border-slate-200 pt-5 print:hidden">
            <Link
              href="/patient/appointments/appointments_history"
              className="inline-block text-sm font-semibold text-teal-700 transition hover:text-teal-900"
            >
              ← Back to appointments
            </Link>
          </div>
        </section>
      )}
    </section>
  );
}
