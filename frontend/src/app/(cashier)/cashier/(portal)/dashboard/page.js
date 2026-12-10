"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import RoleNotifications from "../../../../../components/layout/RoleNotifications";
import "../cashier.css";

const amount = (value) =>
  `Rs. ${Number(value || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

/** Cashier overview: cash figures, notifications and shortcuts to the payment pages. */
export default function CashierDashboardPage() {
  const [balance, setBalance] = useState(null);
  const [paymentCount, setPaymentCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState("");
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
      setPaymentCount(nextPayments.length);
      setNotifications(nextNotifications);
    } catch (requestError) {
      setError(
        userApiError(requestError, "Unable to load cashier records.")
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <main className="cashier-dashboard">
      <header className="cashier-header">
        <div>
          <p className="cashier-eyebrow">MEDICHANNEL / FINANCE</p>
          <h1>Cashier Dashboard</h1>
          <p className="cashier-subtitle">
            Monitor daily cash collections and jump to payment tasks.
          </p>
        </div>

        <div className="cashier-header-actions">
          <span className="cashier-role-badge">Cashier</span>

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

      <RoleNotifications
        notifications={notifications}
        setNotifications={setNotifications}
        tone="amber"
      />

      <section className="cashier-welcome">
        <div>
          <span className="cashier-welcome-label">PAYMENT MANAGEMENT</span>
          <h2>Welcome to your workspace</h2>
          <p>
            Record patient payments, review collections and keep payment
            records up to date.
          </p>
        </div>

        <div className="cashier-welcome-icon" aria-hidden="true">
          Rs.
        </div>
      </section>

      <section className="cashier-overview">
        <div className="cashier-section-heading">
          <div>
            <span className="cashier-section-label">FINANCIAL SUMMARY</span>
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
            <div className="cashier-stat-icon teal">Rs.</div>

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
            <div className="cashier-stat-icon blue">↑</div>

            <div>
              <p>Cash Collected Today</p>
              <h3>
                {loading
                  ? "Loading..."
                  : amount(balance?.todayCashCollected)}
              </h3>
              <span>Today&apos;s cash collections</span>
            </div>
          </article>

          <article className="cashier-stat-card">
            <div className="cashier-stat-icon navy">#</div>

            <div>
              <p>Payment Records</p>
              <h3>{loading ? "Loading..." : paymentCount}</h3>
              <span>Total payment records retrieved</span>
            </div>
          </article>
        </div>
      </section>

      <section className="cashier-quick-grid" aria-label="Payment shortcuts">
        <Link href="/cashier/record-payment" className="cashier-quick-card">
          <strong>Record a payment</strong>
          <span>
            Enter an appointment payment and record cash or card collections.
          </span>
        </Link>

        <Link href="/cashier/payment-records" className="cashier-quick-card">
          <strong>Payment records</strong>
          <span>
            Review recorded transactions and update pending payments.
          </span>
        </Link>
      </section>
    </main>
  );
}
