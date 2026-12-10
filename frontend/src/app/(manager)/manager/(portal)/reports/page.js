
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Printer } from "@deemlol/next-icons";
import { apiFetch, userApiError } from "../../../../../lib/api";
import "./reports.css";

const EMPTY_FILTERS = {
  from: "",
  to: "",
  doctorId: "",
  appointmentStatus: "",
  paymentMethod: "",
  paymentStatus: "",
  sessionType: "",
};

const EMPTY_REPORT = {
  totalAppointments: 0,
  completedAppointments: 0,
  cancelledAppointments: 0,
  noShowAppointments: 0,
  paidPayments: 0,
  pendingPayments: 0,
  totalRevenue: 0,
  pendingRevenue: 0,
  cashPayments: 0,
  cardPayments: 0,
  cashRevenue: 0,
  cardRevenue: 0,
  activeNotices: 0,
  averageRating: 0,
  currentCashBalance: 0,
  appointmentsByDay: [],
  physicalAppointments: 0,
  onlineAppointments: 0,
  noShowPercentage: 0,
  doctorReports: [],
};

const STATUS_LABELS = {
  BOOKED: "Booked",
  ARRIVED: "Arrived",
  IN_CONSULTATION: "In consultation",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
};

function money(value) {
  return `LKR ${Number(value || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(`${value}T00:00:00`);

  return new Intl.DateTimeFormat("en-LK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Colombo",
  }).format(date);
}

export default function ReportsPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [report, setReport] = useState(EMPTY_REPORT);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [doctorLoading, setDoctorLoading] = useState(true);
  const [error, setError] = useState("");
  const [doctorError, setDoctorError] = useState("");

  const loadReport = useCallback(async (selectedFilters = filters) => {
    setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams();

      Object.entries(selectedFilters).forEach(([key, value]) => {
        if (value) query.set(key, value);
      });

      const suffix = query.toString()
        ? `?${query.toString()}`
        : "";

      const result = await apiFetch(`/manager/reports${suffix}`);

      setReport({ ...EMPTY_REPORT, ...result });
    } catch (requestError) {
      setError(
        userApiError(requestError, "Unable to load reports.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport(EMPTY_FILTERS);
  }, [loadReport]);

  useEffect(() => {
    let mounted = true;

    async function loadDoctors() {
      setDoctorLoading(true);
      setDoctorError("");

      try {
        const rows = await apiFetch("/doctors/public");

        if (mounted) {
          setDoctors(Array.isArray(rows) ? rows : []);
        }
      } catch (requestError) {
        if (mounted) {
          setDoctorError(
            userApiError(
              requestError,
              "Doctor filter could not be loaded."
            )
          );
        }
      } finally {
        if (mounted) setDoctorLoading(false);
      }
    }

    loadDoctors();

    return () => {
      mounted = false;
    };
  }, []);

  const updateFilter = (name, value) => {
    setFilters((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const applyFilters = (event) => {
    event.preventDefault();
    loadReport(filters);
  };

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS);
    loadReport(EMPTY_FILTERS);
  };

  const maxDailyAppointments = useMemo(
    () =>
      Math.max(
        1,
        ...(report.appointmentsByDay || []).map((row) =>
          Number(row.appointments || 0)
        )
      ),
    [report.appointmentsByDay]
  );

  const hasFilters = Object.values(filters).some(Boolean);

  const printReport = () => {
    window.print();
  };

  return (
    <main className="reports-page">

      {/* PAGE HEADER */}
      <header className="reports-header">
        <div className="reports-heading-copy">
          <p className="reports-brand">
            MEDICHANNEL / MANAGER
          </p>

          <h1>Reports &amp; Analytics</h1>

          <p>
            Review appointment activity, payment performance
            and doctor-level results using live hospital records.
          </p>
        </div>

        <div className="reports-header-actions">
          <button
            type="button"
            className="reports-outline-button"
            onClick={printReport}
          >
            <Printer size={17} />
            Print report
          </button>

          <Link
            href="/manager/dashboard"
            className="reports-back"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="reports-error" role="alert">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => loadReport(filters)}
            disabled={loading}
          >
            Retry
          </button>
        </div>
      )}

      {/* FILTER PANEL - NOT PRINTED */}
      <section className="reports-filter-panel no-print">
        <div className="reports-section-heading">
          <div>
            <span className="reports-eyebrow">
              REPORT FILTERS
            </span>

            <h2>Choose report criteria</h2>
          </div>

          {hasFilters && (
            <span className="reports-filter-indicator">
              Filters selected
            </span>
          )}
        </div>

        <form
          className="reports-filters"
          onSubmit={applyFilters}
        >
          <div className="reports-filter-field">
            <label htmlFor="report-from">From date</label>

            <input
              id="report-from"
              type="date"
              value={filters.from}
              max={filters.to || undefined}
              onChange={(event) =>
                updateFilter("from", event.target.value)
              }
            />
          </div>

          <div className="reports-filter-field">
            <label htmlFor="report-to">To date</label>

            <input
              id="report-to"
              type="date"
              value={filters.to}
              min={filters.from || undefined}
              onChange={(event) =>
                updateFilter("to", event.target.value)
              }
            />
          </div>

          <div className="reports-filter-field">
            <label htmlFor="report-doctor">Doctor</label>

            <select
              id="report-doctor"
              value={filters.doctorId}
              onChange={(event) =>
                updateFilter("doctorId", event.target.value)
              }
              disabled={doctorLoading}
            >
              <option value="">
                {doctorLoading
                  ? "Loading doctors..."
                  : "All doctors"}
              </option>

              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.fullName || `Doctor #${doctor.id}`}
                </option>
              ))}
            </select>

            {doctorError && <small>{doctorError}</small>}
          </div>

          <div className="reports-filter-field">
            <label htmlFor="report-session-type">
              Session type
            </label>

            <select
              id="report-session-type"
              value={filters.sessionType}
              onChange={(event) =>
                updateFilter("sessionType", event.target.value)
              }
            >
              <option value="">All session types</option>
              <option value="PHYSICAL">Physical</option>
              <option value="ONLINE">Online</option>
            </select>
          </div>

          <div className="reports-filter-field">
            <label htmlFor="report-appointment-status">
              Appointment status
            </label>

            <select
              id="report-appointment-status"
              value={filters.appointmentStatus}
              onChange={(event) =>
                updateFilter(
                  "appointmentStatus",
                  event.target.value
                )
              }
            >
              <option value="">All statuses</option>

              {Object.entries(STATUS_LABELS).map(
                ([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="reports-filter-field">
            <label htmlFor="report-payment-status">
              Payment status
            </label>

            <select
              id="report-payment-status"
              value={filters.paymentStatus}
              onChange={(event) =>
                updateFilter("paymentStatus", event.target.value)
              }
            >
              <option value="">All payment statuses</option>
              <option value="PAID">Paid</option>
              <option value="PENDING">Pending</option>
            </select>
          </div>

          <div className="reports-filter-field">
            <label htmlFor="report-payment-method">
              Payment method
            </label>

            <select
              id="report-payment-method"
              value={filters.paymentMethod}
              onChange={(event) =>
                updateFilter("paymentMethod", event.target.value)
              }
            >
              <option value="">All payment methods</option>
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
            </select>
          </div>

          <div className="reports-filter-actions">
            <button
              type="submit"
              className="reports-primary-button"
              disabled={loading}
            >
              {loading ? "Applying..." : "Apply filters"}
            </button>

            <button
              type="button"
              className="reports-reset-button"
              onClick={resetFilters}
              disabled={loading && !hasFilters}
            >
              Reset
            </button>
          </div>
        </form>
      </section>

      {/* ==================================
          PRINT AREA
          ONLY THIS AREA WILL BE PRINTED
      ================================== */}

      <div className="reports-print-area">

        {/* PRINT TITLE */}
        <div className="reports-print-heading">
          <p className="reports-brand">
            MEDICHANNEL / MANAGER
          </p>

          <h1>Reports &amp; Analytics</h1>

          <p>Hospital appointment and revenue report</p>

          <p>
            Generated:{" "}
            {new Date().toLocaleDateString("en-LK")}
          </p>
        </div>

        {/* HOSPITAL PERFORMANCE */}
        <section className="reports-section">
          <div className="reports-section-heading">
            <div>
              <span className="reports-eyebrow">
                OPERATIONAL SUMMARY
              </span>

              <h2>Hospital performance</h2>

              <p>
                {report.fromDate || report.toDate
                  ? `${formatDate(report.fromDate)} – ${formatDate(report.toDate)}`
                  : "All available appointment dates"}
              </p>
            </div>

            <button
              type="button"
              className="reports-refresh-button no-print"
              onClick={() => loadReport(filters)}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          <div className="reports-metric-grid">
            <article className="reports-metric-card">
              <span>Total appointments</span>
              <strong>
                {loading ? "—" : report.totalAppointments}
              </strong>
              <small>Appointments in selected scope</small>
            </article>

            <article className="reports-metric-card">
              <span>Completed</span>
              <strong>
                {loading ? "—" : report.completedAppointments}
              </strong>
              <small>Consultations completed</small>
            </article>

            <article className="reports-metric-card">
              <span>Cancelled</span>
              <strong>
                {loading ? "—" : report.cancelledAppointments}
              </strong>
              <small>Cancelled appointments</small>
            </article>

            <article className="reports-metric-card">
              <span>No-show rate</span>
              <strong>
                {loading
                  ? "—"
                  : `${Number(report.noShowPercentage || 0).toFixed(2)}%`}
              </strong>
              <small>
                {report.noShowAppointments} no-show appointments
              </small>
            </article>

            <article className="reports-metric-card reports-metric-card-emphasis">
              <span>Paid revenue</span>
              <strong>
                {loading ? "—" : money(report.totalRevenue)}
              </strong>
              <small>{report.paidPayments} paid payments</small>
            </article>

            <article className="reports-metric-card">
              <span>Pending revenue</span>
              <strong>
                {loading ? "—" : money(report.pendingRevenue)}
              </strong>
              <small>
                {report.pendingPayments} pending payments
              </small>
            </article>

            <article className="reports-metric-card">
              <span>Cash balance</span>
              <strong>
                {loading ? "—" : money(report.currentCashBalance)}
              </strong>
              <small>Current recorded cash balance</small>
            </article>

            <article className="reports-metric-card">
              <span>Average rating</span>
              <strong>
                {loading
                  ? "—"
                  : `${Number(report.averageRating || 0).toFixed(2)} / 5`}
              </strong>
              <small>Approved, visible feedback</small>
            </article>
          </div>
        </section>

        {/* FINANCE AND APPOINTMENT CHANNEL */}
        <section className="reports-two-column">
          <article className="reports-panel">
            <div className="reports-panel-heading">
              <div>
                <span className="reports-eyebrow">
                  FINANCE
                </span>

                <h2>Paid revenue by method</h2>
              </div>
            </div>

            <div className="reports-finance-grid">
              <div className="reports-finance-item">
                <span>Cash payments</span>
                <strong>
                  {loading ? "—" : report.cashPayments}
                </strong>
                <b>
                  {loading ? "—" : money(report.cashRevenue)}
                </b>
              </div>

              <div className="reports-finance-item">
                <span>Card payments</span>
                <strong>
                  {loading ? "—" : report.cardPayments}
                </strong>
                <b>
                  {loading ? "—" : money(report.cardRevenue)}
                </b>
              </div>
            </div>

            <div className="reports-finance-footer">
              <span>Active notices</span>
              <strong>
                {loading ? "—" : report.activeNotices}
              </strong>
            </div>
          </article>

          <article className="reports-panel">
            <div className="reports-panel-heading">
              <div>
                <span className="reports-eyebrow">
                  APPOINTMENT CHANNEL
                </span>

                <h2>Physical vs online</h2>
              </div>
            </div>

            <div className="reports-channel-list">
              <div className="reports-channel-row">
                <div>
                  <span>Physical</span>
                  <strong>
                    {loading ? "—" : report.physicalAppointments}
                  </strong>
                </div>

                <div className="reports-track">
                  <span
                    style={{
                      width: `${
                        report.totalAppointments
                          ? (report.physicalAppointments /
                              report.totalAppointments) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div className="reports-channel-row">
                <div>
                  <span>Online</span>
                  <strong>
                    {loading ? "—" : report.onlineAppointments}
                  </strong>
                </div>

                <div className="reports-track">
                  <span
                    style={{
                      width: `${
                        report.totalAppointments
                          ? (report.onlineAppointments /
                              report.totalAppointments) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </article>
        </section>

        {/* DAILY ACTIVITY */}
        <section className="reports-panel reports-table-panel">
          <div className="reports-panel-heading">
            <div>
              <span className="reports-eyebrow">
                DAILY ACTIVITY
              </span>

              <h2>Appointments per day</h2>
            </div>
          </div>

          {(report.appointmentsByDay || []).length > 0 ? (
            <div className="reports-daily-chart">
              {report.appointmentsByDay.map((row) => (
                <div
                  className="reports-daily-row"
                  key={row.date}
                >
                  <span>{formatDate(row.date)}</span>

                  <div className="reports-daily-track">
                    <span
                      style={{
                        width: `${
                          (Number(row.appointments || 0) /
                            maxDailyAppointments) *
                          100
                        }%`,
                      }}
                    />
                  </div>

                  <strong>{row.appointments}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="reports-empty">
              {loading
                ? "Loading daily activity..."
                : "No appointment data for the selected filters."}
            </p>
          )}
        </section>

        {/* DOCTOR PERFORMANCE */}
        <section className="reports-panel reports-table-panel">
          <div className="reports-panel-heading">
            <div>
              <span className="reports-eyebrow">
                DOCTOR PERFORMANCE
              </span>

              <h2>Doctor-level results</h2>

              <p>
                Aggregated appointment and approved feedback statistics.
              </p>
            </div>
          </div>

          <div className="reports-table-wrap">
            <table className="reports-table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Appointments</th>
                  <th>Completed</th>
                  <th>No-show</th>
                  <th>Average rating</th>
                </tr>
              </thead>

              <tbody>
                {(report.doctorReports || []).map((row) => (
                  <tr key={row.doctorId}>
                    <td>
                      {row.doctorName || `Doctor #${row.doctorId}`}
                    </td>

                    <td>{row.appointments}</td>
                    <td>{row.completedAppointments}</td>
                    <td>{row.noShowAppointments}</td>

                    <td>
                      {Number(row.averageRating || 0).toFixed(2)} / 5
                    </td>
                  </tr>
                ))}

                {!loading &&
                  !(report.doctorReports || []).length && (
                    <tr>
                      <td
                        colSpan="5"
                        className="reports-empty-cell"
                      >
                        No doctor results for the selected filters.
                      </td>
                    </tr>
                  )}

                {loading && (
                  <tr>
                    <td
                      colSpan="5"
                      className="reports-empty-cell"
                    >
                      Loading doctor results...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

      </div>
      {/* END PRINT AREA */}

    </main>
  );
}
