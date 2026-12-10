"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import RoleNotifications from "../../../../../components/layout/RoleNotifications";
import "../pharmacy.css";

/** Pharmacy overview: prescription counts, notifications and shortcuts. */
export default function PharmacyDashboardPage() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setError("");

    try {
      const [nextPrescriptions, nextNotifications] = await Promise.all([
        apiFetch("/pharmacy/prescriptions"),
        apiFetch("/notifications/mine"),
      ]);

      setPrescriptions(nextPrescriptions);
      setNotifications(nextNotifications);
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

  const pendingCount = useMemo(
    () => prescriptions.filter((item) => item.status === "PENDING").length,
    [prescriptions]
  );

  const dispensedCount = useMemo(
    () => prescriptions.filter((item) => item.status === "DISPENSED").length,
    [prescriptions]
  );

  return (
    <main className="pharmacy-dashboard">
      <header className="pharmacy-header">
        <div>
          <p className="pharmacy-eyebrow">MEDICHANNEL / PHARMACY</p>
          <h1>Pharmacy Dashboard</h1>
          <p className="pharmacy-subtitle">
            See how many prescriptions are waiting and how many have been
            dispensed.
          </p>
        </div>

        <div className="pharmacy-header-actions">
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

      <section className="pharmacy-notifications">
        <RoleNotifications
          notifications={notifications}
          setNotifications={setNotifications}
          tone="indigo"
        />
      </section>

      <section className="pharmacy-welcome">
        <div>
          <span>PHARMACY WORKSPACE</span>
          <h2>Prescription Management</h2>
          <p>
            Review prescriptions from completed consultations and record
            when medicines have been dispensed.
          </p>
        </div>
        <div className="pharmacy-welcome-icon">✚</div>
      </section>

      <section className="pharmacy-statistics">
        <article className="pharmacy-stat-card">
          <div className="pharmacy-stat-icon total-icon">▤</div>
          <div>
            <p>Total Prescriptions</p>
            <strong>{loading ? "…" : prescriptions.length}</strong>
          </div>
        </article>

        <article className="pharmacy-stat-card">
          <div className="pharmacy-stat-icon pending-icon">◷</div>
          <div>
            <p>Waiting to Dispense</p>
            <strong>{loading ? "…" : pendingCount}</strong>
          </div>
        </article>

        <article className="pharmacy-stat-card">
          <div className="pharmacy-stat-icon dispensed-icon">✓</div>
          <div>
            <p>Dispensed</p>
            <strong>{loading ? "…" : dispensedCount}</strong>
          </div>
        </article>
      </section>

      <section className="pharmacy-quick-grid" aria-label="Prescription shortcuts">
        <Link href="/pharmacy/pending-prescriptions" className="pharmacy-quick-card">
          <strong>Pending prescriptions</strong>
          <span>Work through the queue and mark medicines as dispensed.</span>
        </Link>

        <Link href="/pharmacy/dispensed-prescriptions" className="pharmacy-quick-card">
          <strong>Dispensed prescriptions</strong>
          <span>Look up prescriptions that have already been dispensed.</span>
        </Link>
      </section>
    </main>
  );
}
