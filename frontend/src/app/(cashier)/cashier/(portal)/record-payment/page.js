"use client";

import Link from "next/link";
import { useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import "../cashier.css";

const emptyForm = {
  appointmentId: "",
  amount: "",
  paymentMethod: "CASH",
  paymentStatus: "PAID",
};

/** Records a new appointment payment. */
export default function RecordPaymentPage() {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  async function recordPayment(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const saved = await apiFetch("/cashier/payments", {
        method: "POST",
        body: JSON.stringify({
          appointmentId: Number(form.appointmentId),
          amount: Number(form.amount),
          paymentMethod:
            form.paymentStatus === "PAID" ? form.paymentMethod : null,
          paymentStatus: form.paymentStatus,
        }),
      });

      setSuccess(
        `Payment #${saved.id} recorded for appointment #${saved.appointmentId}.`
      );
      setForm(emptyForm);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to record this payment."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="cashier-page">
      <header className="cashier-header">
        <div>
          <p className="cashier-eyebrow">MEDICHANNEL / FINANCE</p>
          <h1>Record Payment</h1>
          <p className="cashier-subtitle">
            Enter the appointment payment details to record a collection.
          </p>
        </div>

        <div className="cashier-header-actions">
          <Link href="/cashier/payment-records" className="cashier-header-link">
            View payment records
          </Link>
        </div>
      </header>

      {error && (
        <div className="cashier-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="cashier-success" role="status">
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={recordPayment} className="cashier-form-card cashier-single-form">
        <div className="cashier-card-heading">
          <div className="cashier-form-heading-icon">+</div>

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
                setForm({ ...form, appointmentId: event.target.value })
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
                setForm({ ...form, amount: event.target.value })
              }
            />
          </label>

          <label>
            Payment Status

            <select
              value={form.paymentStatus}
              onChange={(event) =>
                setForm({ ...form, paymentStatus: event.target.value })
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
                setForm({ ...form, paymentMethod: event.target.value })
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
    </div>
  );
}
