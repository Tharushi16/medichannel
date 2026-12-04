
"use client";

import { useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../lib/api";
import LogoutButton from "../../../../components/layout/LogoutButton";
import RoleNotifications from "../../../../components/layout/RoleNotifications";
import "./dashboard.css";

const emptyForm = {
  appointmentId: "",
  amount: "",
  paymentMethod: "CASH",
  paymentStatus: "PAID",
};

/** Cashier workspace backed by live payment records and cash balance. */
export default function CashierDashboardPage() {
  const [balance, setBalance] = useState(null);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setError("");
    setLoading(true);

    try {
      const [nextBalance, nextPayments, nextNotifications] =
        await Promise.all([
          apiFetch("/cashier/balance"),
          apiFetch("/cashier/payments"),
          apiFetch("/notifications/mine"),
        ]);

      setBalance(nextBalance);
      setPayments(nextPayments);
      setNotifications(nextNotifications);
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to load cashier records."
        )
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function recordPayment(event) {
    event.preventDefault();

    setSaving(true);
    setError("");

    try {
      const saved = await apiFetch("/cashier/payments", {
        method: "POST",
        body: JSON.stringify({
          appointmentId: Number(form.appointmentId),
          amount: Number(form.amount),
          paymentMethod:
            form.paymentStatus === "PAID"
              ? form.paymentMethod
              : null,
          paymentStatus: form.paymentStatus,
        }),
      });

      setPayments((current) => [saved, ...current]);
      setForm(emptyForm);

      await load();
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to record this payment."
        )
      );
    } finally {
      setSaving(false);
    }
  }

  async function updatePayment(item, paymentStatus) {
    setError("");

    try {
      const updated = await apiFetch(
        `/cashier/payments/${item.id}`,
        {
          method: "PUT",
          body: JSON.stringify({
            appointmentId: item.appointmentId,
            amount: item.amount,
            paymentMethod:
              paymentStatus === "PAID"
                ? item.paymentMethod || "CASH"
                : null,
            paymentStatus,
          }),
        }
      );

      setPayments((current) =>
        current.map((row) =>
          row.id === updated.id ? updated : row
        )
      );

      await load();
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to update this payment."
        )
      );
    }
  }

  const amount = (value) =>
    `Rs. ${Number(value || 0).toLocaleString("en-LK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <main className="cashier-dashboard">
      <header className="cashier-header">
        <div>
          <p className="cashier-eyebrow">
            MEDICHANNEL / FINANCE
          </p>

          <h1>Cashier Dashboard</h1>

          <p className="cashier-subtitle">
            Record patient payments and monitor daily cash collections.
          </p>
        </div>

        <div className="cashier-header-actions">
          <span className="cashier-role-badge">
            Cashier
          </span>

          <button
            type="button"
            className="cashier-refresh-button"
            onClick={load}
            disabled={loading}
          >
            {loading ? "Loading..." : "↻ Refresh"}
          </button>

          <LogoutButton className="cashier-logout-button" />
        </div>
      </header>

      {error && (
        <div className="cashier-error" role="alert">
          <span>{error}</span>

          <button type="button" onClick={load}>
            Retry
          </button>
        </div>
      )}

      <RoleNotifications
        notifications={notifications}
        setNotifications={setNotifications}
        tone="amber"
      />

      <section className="cashier-welcome">
        <div>
          <span className="cashier-welcome-label">
            PAYMENT MANAGEMENT
          </span>

          <h2>Welcome to your workspace</h2>

          <p>
            Manage payment transactions, record collections,
            and review payment records securely.
          </p>
        </div>

        <div className="cashier-welcome-icon" aria-hidden="true">
          Rs.
        </div>
      </section>

      <section className="cashier-overview">
        <div className="cashier-section-heading">
          <div>
            <span className="cashier-section-label">
              FINANCIAL SUMMARY
            </span>

            <h2>Cash Overview</h2>

            <p>Current collection information from the backend.</p>
          </div>

          <span className="cashier-live-indicator">
            <span />
            Live data
          </span>
        </div>

        <div className="cashier-stat-grid">
          <article className="cashier-stat-card">
            <div className="cashier-stat-icon teal">
              Rs.
            </div>

            <div>
              <p>Current Cash Balance</p>

              <h3>
                {loading
                  ? "Loading..."
                  : amount(balance?.currentCashBalance)}
              </h3>

              <span>Current available cash balance</span>
            </div>
          </article>

          <article className="cashier-stat-card">
            <div className="cashier-stat-icon blue">
              ↑
            </div>

            <div>
              <p>Cash Collected Today</p>

              <h3>
                {loading
                  ? "Loading..."
                  : amount(balance?.todayCashCollected)}
              </h3>

              <span>Today's cash collections</span>
            </div>
          </article>

          <article className="cashier-stat-card">
            <div className="cashier-stat-icon navy">
              #
            </div>

            <div>
              <p>Payment Records</p>

              <h3>
                {loading ? "Loading..." : payments.length}
              </h3>

              <span>Total payment records retrieved</span>
            </div>
          </article>
        </div>
      </section>

      <section className="cashier-workspace">
        <form
          onSubmit={recordPayment}
          className="cashier-form-card"
        >
          <div className="cashier-card-heading">
            <div className="cashier-form-heading-icon">
              +
            </div>

            <div>
              <h2>Record Payment</h2>
              <p>Enter the appointment payment details.</p>
            </div>
          </div>

          <div className="cashier-form-fields">
            <label>
              Appointment ID

              <input
                type="number"
                min="1"
                required
                placeholder="Enter appointment ID"
                value={form.appointmentId}
                onChange={(event) =>
                  setForm({
                    ...form,
                    appointmentId: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Amount (LKR)

              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="Enter payment amount"
                value={form.amount}
                onChange={(event) =>
                  setForm({
                    ...form,
                    amount: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Payment Status

              <select
                value={form.paymentStatus}
                onChange={(event) =>
                  setForm({
                    ...form,
                    paymentStatus: event.target.value,
                  })
                }
              >
                <option value="PAID">Paid</option>
                <option value="PENDING">Pending</option>
              </select>
            </label>

            <label>
              Payment Method

              <select
                value={form.paymentMethod}
                onChange={(event) =>
                  setForm({
                    ...form,
                    paymentMethod: event.target.value,
                  })
                }
              >
                <option value="CASH">Cash</option>
                <option value="CARD">Card</option>
              </select>
            </label>

            <button
              type="submit"
              className="cashier-submit-button"
              disabled={saving}
            >
              {saving ? "Saving Payment..." : "Record Payment →"}
            </button>
          </div>
        </form>

        <section className="cashier-payments-card">
          <div className="cashier-card-heading payment-heading">
            <div>
              <h2>Payment Records</h2>
              <p>View and update recorded transactions.</p>
            </div>

            <span className="cashier-record-count">
              {payments.length} Records
            </span>
          </div>

          <div className="cashier-table-wrapper">
            <table className="cashier-table">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Appointment</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {payments.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>#{item.id}</strong>
                    </td>

                    <td>#{item.appointmentId}</td>

                    <td className="cashier-amount">
                      {amount(item.amount)}
                    </td>

                    <td>
                      {item.paymentMethod || "—"}
                    </td>

                    <td>
                      <select
                        className={`cashier-status-select ${
                          item.paymentStatus === "PAID"
                            ? "paid"
                            : "pending"
                        }`}
                        value={item.paymentStatus}
                        onChange={(event) =>
                          updatePayment(
                            item,
                            event.target.value
                          )
                        }
                      >
                        <option value="PENDING">
                          Pending
                        </option>

                        <option value="PAID">
                          Paid
                        </option>
                      </select>
                    </td>
                  </tr>
                ))}

                {payments.length === 0 && (
                  <tr>
                    <td colSpan="5" className="cashier-empty">
                      {loading
                        ? "Loading payment records..."
                        : "No payment records found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </section>

      <footer className="cashier-footer">
        © 2026 MediChannel. Hospital Management System.
      </footer>
    </main>
  );
}
