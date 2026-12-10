"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import PrescriptionCard from "../../../../../components/pharmacy/PrescriptionCard";
import "../pharmacy.css";

/** Queue of prescriptions waiting to be dispensed. */
export default function PendingPrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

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

  async function dispense(id) {
    setProcessingId(id);
    setError("");

    try {
      await apiFetch(`/pharmacy/prescriptions/${id}/dispense`, {
        method: "PATCH",
      });

      await load();
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to mark this prescription as dispensed."
        )
      );
    } finally {
      setProcessingId(null);
    }
  }

  const pending = prescriptions.filter((item) => item.status === "PENDING");

  return (
    <div className="pharmacy-page">
      <header className="pharmacy-header">
        <div>
          <p className="pharmacy-eyebrow">MEDICHANNEL / PHARMACY</p>
          <h1>Pending Prescriptions</h1>
          <p className="pharmacy-subtitle">
            Dispense medicines for prescriptions from completed consultations.
          </p>
        </div>

        <div className="pharmacy-header-actions">
          <Link href="/pharmacy/dispensed-prescriptions" className="pharmacy-header-link">
            View dispensed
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
            <h2>Waiting to Dispense</h2>
            <p>{loading ? "Loading..." : `${pending.length} prescriptions in the queue.`}</p>
          </div>
        </div>

        {loading ? (
          <div className="pharmacy-empty">Loading prescriptions...</div>
        ) : pending.length === 0 ? (
          <div className="pharmacy-empty">
            <span>▤</span>
            <h3>No pending prescriptions</h3>
            <p>Every prescription has been dispensed.</p>
          </div>
        ) : (
          <div className="pharmacy-prescription-list">
            {pending.map((item) => (
              <PrescriptionCard
                key={item.consultationId}
                item={item}
                footer={
                  <div className="prescription-footer">
                    <span>Awaiting dispensing</span>
                    <button
                      type="button"
                      className="dispense-button"
                      onClick={() => dispense(item.consultationId)}
                      disabled={processingId === item.consultationId}
                    >
                      {processingId === item.consultationId
                        ? "Processing..."
                        : "✓ Mark as dispensed"}
                    </button>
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
