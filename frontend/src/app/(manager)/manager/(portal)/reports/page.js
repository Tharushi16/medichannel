"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ReportAnalytics } from "@deemlol/next-icons";
import { apiFetch, userApiError } from "../../../../../lib/api";
import "./reports.css";

const emptyFilters = {
  from: "",
  to: "",
  doctorId: "",
  appointmentStatus: "",
  paymentMethod: "",
  paymentStatus: "",
  sessionType: "",
};

const emptyReport = {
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

export default function ReportsPage() {
  const [filters, setFilters] = useState(emptyFilters);
  const [report, setReport] = useState(emptyReport);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReport(selectedFilters = filters) {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams();
      Object.entries(selectedFilters).forEach(([key, value]) => {
        if (value) query.set(key === "from" ? "from" : key === "to" ? "to" : key, value);
      });
      const result = await apiFetch(`/manager/reports${query.toString() ? `?${query}` : ""}`);
      setReport(result);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load reports."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    Promise.all([apiFetch("/manager/reports"), apiFetch("/doctors/active")])
      .then(([result, doctorRows]) => {
        setReport(result);
        setDoctors(doctorRows);
      })
      .catch((requestError) => setError(userApiError(requestError, "Unable to load reports.")))
      .finally(() => setLoading(false));
  }, []);

  const amount = (value) => `Rs. ${Number(value || 0).toLocaleString("en-LK", { minimumFractionDigits: 2 })}`;
  const updateFilter = (name, value) => setFilters((current) => ({ ...current, [name]: value }));
  const submitFilters = (event) => {
    event.preventDefault();
    loadReport(filters);
  };
  const resetFilters = () => {
    setFilters(emptyFilters);
    loadReport(emptyFilters);
  };

  return (
    <main className="reports-page">
      <header className="reports-header">
        <div><p className="reports-brand">MEDICHANNEL / MANAGER</p><h1>Reports & Analytics</h1><p>Filter live operational metrics from the current database.</p></div>
        <Link href="/manager/dashboard" className="reports-back">Back to Dashboard</Link>
      </header>

      {error && <div className="reports-error" role="alert"><span>{error}</span><button type="button" onClick={() => loadReport(filters)}>Retry</button></div>}

      <section className="reports-content">
        <div className="reports-card">
          <div className="reports-icon" aria-hidden="true"><ReportAnalytics size={36} strokeWidth={1.7} /></div>
          <h2>Hospital Activity</h2>
          <p>{loading ? "Loading report..." : "Report generated from appointments, payments, notices and feedback."}</p>

          <form className="reports-filters" onSubmit={submitFilters}>
            <div className="reports-filter-field"><label htmlFor="report-from">From date</label><input id="report-from" type="date" value={filters.from} onChange={(event) => updateFilter("from", event.target.value)} /></div>
            <div className="reports-filter-field"><label htmlFor="report-to">To date</label><input id="report-to" type="date" value={filters.to} onChange={(event) => updateFilter("to", event.target.value)} /></div>
            <div className="reports-filter-field"><label htmlFor="report-doctor">Doctor</label><select id="report-doctor" value={filters.doctorId} onChange={(event) => updateFilter("doctorId", event.target.value)}><option value="">All doctors</option>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>Doctor #{doctor.id}</option>)}</select></div>
            <div className="reports-filter-field"><label htmlFor="report-session-type">Session type</label><select id="report-session-type" value={filters.sessionType} onChange={(event) => updateFilter("sessionType", event.target.value)}><option value="">All types</option><option value="PHYSICAL">Physical</option><option value="ONLINE">Online</option></select></div>
            <div className="reports-filter-field"><label htmlFor="report-appointment-status">Appointment status</label><select id="report-appointment-status" value={filters.appointmentStatus} onChange={(event) => updateFilter("appointmentStatus", event.target.value)}><option value="">All statuses</option><option value="BOOKED">Booked</option><option value="ARRIVED">Arrived</option><option value="IN_CONSULTATION">In consultation</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option><option value="NO_SHOW">No-show</option></select></div>
            <div className="reports-filter-field"><label htmlFor="report-payment-status">Payment status</label><select id="report-payment-status" value={filters.paymentStatus} onChange={(event) => updateFilter("paymentStatus", event.target.value)}><option value="">All payment statuses</option><option value="PAID">Paid</option><option value="PENDING">Pending</option></select></div>
            <div className="reports-filter-field"><label htmlFor="report-payment-method">Payment method</label><select id="report-payment-method" value={filters.paymentMethod} onChange={(event) => updateFilter("paymentMethod", event.target.value)}><option value="">All methods</option><option value="CASH">Cash</option><option value="CARD">Card</option></select></div>
            <div className="reports-filter-actions"><button type="submit" className="reports-primary-button" disabled={loading}>{loading ? "Loading..." : "Apply filters"}</button><button type="button" className="reports-reset-button" onClick={resetFilters}>Reset</button></div>
          </form>

          <div className="reports-grid">
            <div><span>Total appointments</span><strong>{loading ? "—" : report.totalAppointments}</strong></div>
            <div><span>Completed</span><strong>{loading ? "—" : report.completedAppointments}</strong></div>
            <div><span>Cancelled</span><strong>{loading ? "—" : report.cancelledAppointments}</strong></div>
            <div><span>No-show</span><strong>{loading ? "—" : report.noShowAppointments}</strong></div>
            <div><span>Paid payments</span><strong>{loading ? "—" : report.paidPayments}</strong></div>
            <div><span>Pending payments</span><strong>{loading ? "—" : report.pendingPayments}</strong></div>
            <div><span>Total revenue</span><strong>{loading ? "—" : amount(report.totalRevenue)}</strong></div>
            <div><span>Pending revenue</span><strong>{loading ? "—" : amount(report.pendingRevenue)}</strong></div>
            <div><span>Active notices</span><strong>{loading ? "—" : report.activeNotices}</strong></div>
            <div><span>Average rating</span><strong>{loading ? "—" : `${Number(report.averageRating || 0).toFixed(1)} / 5`}</strong></div>
            <div><span>Current cash balance</span><strong>{loading ? "—" : amount(report.currentCashBalance)}</strong></div>
          </div>

          <div className="reports-payment-breakdown">
            <h3>Paid revenue by payment method</h3>
            <div className="reports-payment-row"><div><span>Cash</span><strong>{loading ? "—" : `${report.cashPayments} payments · ${amount(report.cashRevenue)}`}</strong></div><div><span>Card</span><strong>{loading ? "—" : `${report.cardPayments} payments · ${amount(report.cardRevenue)}`}</strong></div></div>
          </div>

          <div className="reports-payment-breakdown">
            <h3>Appointment mix</h3>
            <div className="reports-payment-row"><div><span>Physical</span><strong>{loading ? "—" : report.physicalAppointments}</strong></div><div><span>Online</span><strong>{loading ? "—" : report.onlineAppointments}</strong></div><div><span>No-show rate</span><strong>{loading ? "—" : `${Number(report.noShowPercentage || 0).toFixed(2)}%`}</strong></div></div>
          </div>

          <div className="reports-payment-breakdown"><h3>Appointments per day</h3><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th className="p-2">Date</th><th className="p-2">Appointments</th></tr></thead><tbody>{(report.appointmentsByDay || []).map((row) => <tr key={row.date} className="border-t"><td className="p-2">{row.date}</td><td className="p-2">{row.appointments}</td></tr>)}{!loading && !(report.appointmentsByDay || []).length && <tr><td className="p-2" colSpan="2">No appointment data for the selected filters.</td></tr>}</tbody></table></div></div>

          <div className="reports-payment-breakdown"><h3>Doctor-level results</h3><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th className="p-2">Doctor</th><th className="p-2">Appointments</th><th className="p-2">Completed</th><th className="p-2">No-show</th><th className="p-2">Average rating</th></tr></thead><tbody>{(report.doctorReports || []).map((row) => <tr key={row.doctorId} className="border-t"><td className="p-2">{row.doctorName}</td><td className="p-2">{row.appointments}</td><td className="p-2">{row.completedAppointments}</td><td className="p-2">{row.noShowAppointments}</td><td className="p-2">{Number(row.averageRating || 0).toFixed(2)} / 5</td></tr>)}{!loading && !(report.doctorReports || []).length && <tr><td className="p-2" colSpan="5">No doctor results for the selected filters.</td></tr>}</tbody></table></div></div>
        </div>
      </section>
    </main>
  );
}
