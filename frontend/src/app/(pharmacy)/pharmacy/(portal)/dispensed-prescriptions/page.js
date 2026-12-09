"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import PrescriptionCard from "../../../../../components/pharmacy/PrescriptionCard";
import "../pharmacy.css";

/** Read-only history of prescriptions that have been dispensed. */
export default function DispensedPrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setError("");

    try {
      setPrescriptions(await apiFetch("/pharmacy/prescriptions"));
    } catch (requestError) {
      setError(
        userApiError(requestError, "Unable to load pharmacy prescriptions.")
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const dispensed = prescriptions.filter(
    (item) => item.status === "DISPENSED"
  );

  return (
    <div className="pharmacy-page">
      <header className="pharmacy-header">
        <div>
          <p className="pharmacy-eyebrow">MEDICHANNEL / PHARMACY</p>
          <h1>Dispensed Prescriptions</h1>
          <p className="pharmacy-subtitle">
            Prescriptions that have already been dispensed.
          </p>
        </div>

        <div className="pharmacy-header-actions">
          <Link href="/pharmacy/pending-prescriptions" className="pharmacy-header-link">
            View pending
          </Link>

          <button
            type="button"
            className="pharmacy-refresh"
            onClick={load}
            disabled={loading}
          >
            {loading ? "Loading..." : "↻ Refresh"}
          </button>
        </div>
      </header>

      {error && (
        <div className="pharmacy-error" role="alert">
          {error}
        </div>
      )}

      <section className="pharmacy-records">
        <div className="pharmacy-section-heading">
          <div>
            <h2>Dispensing History</h2>
            <p>{loading ? "Loading..." : `${dispensed.length} dispensed prescriptions.`}</p>
          </div>
        </div>

        {loading ? (
          <div className="pharmacy-empty">Loading prescriptions...</div>
        ) : dispensed.length === 0 ? (
          <div className="pharmacy-empty">
            <span>✓</span>
            <h3>No dispensed prescriptions yet</h3>
            <p>Prescriptions appear here once they are dispensed.</p>
          </div>
        ) : (
          <div className="pharmacy-prescription-list">
            {dispensed.map((item) => (
              <PrescriptionCard
                key={item.consultationId}
                item={item}
                footer={
                  <div className="prescription-footer dispensed-footer">
                    <span>✓ Prescription dispensed</span>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
