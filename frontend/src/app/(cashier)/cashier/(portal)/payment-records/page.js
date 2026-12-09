"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import "../cashier.css";

const amount = (value) =>
  `Rs. ${Number(value || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

/** Lists recorded payments and lets the cashier update their status. */
export default function PaymentRecordsPage() {
  const [payments, setPayments] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setError("");
    setLoading(true);

    try {
      setPayments(await apiFetch("/cashier/payments"));
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load payment records."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function updatePayment(item, paymentStatus) {
    setError("");

    try {
      const updated = await apiFetch(`/cashier/payments/${item.id}`, {
        method: "PUT",
        body: JSON.stringify({
          appointmentId: item.appointmentId,
          amount: item.amount,
          paymentMethod:
            paymentStatus === "PAID" ? item.paymentMethod || "CASH" : null,
          paymentStatus,
        }),
      });

      setPayments((current) =>
        current.map((row) => (row.id === updated.id ? updated : row))
      );
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to update this payment."));
    }
  }

  return (
    <div className="cashier-page">
      <header className="cashier-header">
        <div>
          <p className="cashier-eyebrow">MEDICHANNEL / FINANCE</p>
          <h1>Payment Records</h1>
          <p className="cashier-subtitle">
            View recorded transactions and update their payment status.
          </p>
        </div>

        <div className="cashier-header-actions">
          <Link href="/cashier/record-payment" className="cashier-header-link">
            + Record payment
          </Link>

          <button
            type="button"
            className="cashier-refresh-button"
            onClick={load}
            disabled={loading}
          >
            {loading ? "Loading..." : "↻ Refresh"}
          </button>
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
                  <td className="cashier-amount">{amount(item.amount)}</td>
                  <td>{item.paymentMethod || "—"}</td>
                  <td>
                    <select
                      className={`cashier-status-select ${
                        item.paymentStatus === "PAID" ? "paid" : "pending"
                      }`}
                      value={item.paymentStatus}
                      onChange={(event) =>
                        updatePayment(item, event.target.value)
                      }
                    >
                      <option value="PENDING">Pending</option>
                      <option value="PAID">Paid</option>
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
    </div>
  );
}
