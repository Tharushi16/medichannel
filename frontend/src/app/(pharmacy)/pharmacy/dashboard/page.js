
"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../lib/api";
import LogoutButton from "../../../../components/layout/LogoutButton";
import RoleNotifications from "../../../../components/layout/RoleNotifications";
import "./dashboard.css";

export default function PharmacyDashboardPage() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [filter, setFilter] = useState("ALL");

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
        userApiError(
          requestError,
          "Unable to load pharmacy prescriptions."
        )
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
      const updated = await apiFetch(
        `/pharmacy/prescriptions/${id}/dispense`,
        { method: "PATCH" }
      );

      setPrescriptions((current) =>
        current.map((item) =>
          item.consultationId === updated.consultationId
            ? updated
            : item
        )
      );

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

  const pendingCount = useMemo(
    () =>
      prescriptions.filter((item) => item.status === "PENDING").length,
    [prescriptions]
  );

  const dispensedCount = useMemo(
    () =>
      prescriptions.filter((item) => item.status === "DISPENSED").length,
    [prescriptions]
  );

  const filteredPrescriptions = useMemo(() => {
    if (filter === "ALL") return prescriptions;

    return prescriptions.filter((item) => item.status === filter);
  }, [prescriptions, filter]);

  return (
    <main className="pharmacy-dashboard">
      <header className="pharmacy-header">
        <div>
          <p className="pharmacy-eyebrow">MEDICHANNEL / PHARMACY</p>
          <h1>Pharmacy Dashboard</h1>
          <p className="pharmacy-subtitle">
            Manage prescriptions and update medicine dispensing records.
          </p>
        </div>

        <div className="pharmacy-header-actions">
          <button
            type="button"
            className="pharmacy-refresh"
            onClick={load}
            disabled={loading}
          >
            ↻ Refresh
          </button>
          <LogoutButton className="pharmacy-logout" />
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
            <strong>{prescriptions.length}</strong>
          </div>
        </article>

        <article className="pharmacy-stat-card">
          <div className="pharmacy-stat-icon pending-icon">◷</div>
          <div>
            <p>Waiting to Dispense</p>
            <strong>{pendingCount}</strong>
          </div>
        </article>

        <article className="pharmacy-stat-card">
          <div className="pharmacy-stat-icon dispensed-icon">✓</div>
          <div>
            <p>Dispensed</p>
            <strong>{dispensedCount}</strong>
          </div>
        </article>
      </section>

      <section className="pharmacy-records">
        <div className="pharmacy-section-heading">
          <div>
            <h2>Prescription Records</h2>
            <p>Review patient prescriptions and dispensing status.</p>
          </div>

          <select
            className="pharmacy-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            aria-label="Filter prescriptions"
          >
            <option value="ALL">All Prescriptions</option>
            <option value="PENDING">Pending</option>
            <option value="DISPENSED">Dispensed</option>
          </select>
        </div>

        {loading ? (
          <div className="pharmacy-empty">Loading prescriptions...</div>
        ) : filteredPrescriptions.length === 0 ? (
          <div className="pharmacy-empty">
            <span>▤</span>
            <h3>No prescriptions found</h3>
            <p>
              There are no prescriptions in this category at the moment.
            </p>
          </div>
        ) : (
          <div className="pharmacy-prescription-list">
            {filteredPrescriptions.map((item) => (
              <article
                className="pharmacy-prescription-card"
                key={item.consultationId}
              >
                <div className="prescription-top">
                  <div className="prescription-patient">
                    <div className="patient-avatar">
                      {item.patientName?.charAt(0)?.toUpperCase() || "P"}
                    </div>

                    <div>
                      <h3>{item.patientName}</h3>
                      <p>
                        Appointment #{item.appointmentId} · Consultation #
                        {item.consultationId}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`pharmacy-status ${
                      item.status === "PENDING"
                        ? "status-pending"
                        : "status-dispensed"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <div className="medicine-heading">
                  <h4>Prescribed Medicines</h4>
                  <span>{item.medications?.length || 0} items</span>
                </div>

                <div className="medicine-list">
                  {item.medications?.map((medicine, index) => (
                    <div
                      className="medicine-item"
                      key={`${medicine.name}-${index}`}
                    >
                      <div className="medicine-symbol">✚</div>
                      <div>
                        <strong>{medicine.name}</strong>
                        <p>
                          {medicine.dosage} · {medicine.frequency} ·{" "}
                          {medicine.duration}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {item.status === "PENDING" && (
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
                )}

                {item.status === "DISPENSED" && (
                  <div className="prescription-footer dispensed-footer">
                    <span>✓ Prescription dispensed</span>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="pharmacy-footer">
        MediChannel Pharmacy Management
      </footer>
    </main>
  );
}
