"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ReportAnalytics } from "@deemlol/next-icons";
import { apiFetch, userApiError } from "../../../../lib/api";
import "./reports.css";

const emptyReport = { totalAppointments: 0, completedAppointments: 0, cancelledAppointments: 0, noShowAppointments: 0, paidPayments: 0, pendingPayments: 0, totalRevenue: 0, pendingRevenue: 0, activeNotices: 0, averageRating: 0 };

export default function ReportsPage() {
  const [report, setReport] = useState(emptyReport);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReport() {
    setLoading(true); setError("");
    try { setReport(await apiFetch("/manager/reports")); }
    catch (requestError) { setError(userApiError(requestError, "Unable to load reports.")); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadReport(); }, []);
  const amount = (value) => `Rs. ${Number(value || 0).toLocaleString("en-LK", { minimumFractionDigits: 2 })}`;

  return <main className="reports-page"><header className="reports-header"><div><p className="reports-brand">MEDICHANNEL / MANAGER</p><h1>Reports & Analytics</h1><p>Live operational metrics from the current database.</p></div><Link href="/manager/dashboard" className="reports-back">Back to Dashboard</Link></header>{error && <div className="reports-error" role="alert">{error}<button type="button" onClick={loadReport}>Retry</button></div>}<section className="reports-content"><div className="reports-card"><div className="reports-icon" aria-hidden="true"><ReportAnalytics size={36} strokeWidth={1.7} /></div><h2>Hospital Activity</h2><p>{loading ? "Loading report..." : "Report generated from appointments, payments, notices and feedback."}</p><div className="reports-grid"><div><span>Total appointments</span><strong>{loading ? "—" : report.totalAppointments}</strong></div><div><span>Completed</span><strong>{loading ? "—" : report.completedAppointments}</strong></div><div><span>Cancelled</span><strong>{loading ? "—" : report.cancelledAppointments}</strong></div><div><span>No-show</span><strong>{loading ? "—" : report.noShowAppointments}</strong></div><div><span>Paid payments</span><strong>{loading ? "—" : report.paidPayments}</strong></div><div><span>Pending payments</span><strong>{loading ? "—" : report.pendingPayments}</strong></div><div><span>Total revenue</span><strong>{loading ? "—" : amount(report.totalRevenue)}</strong></div><div><span>Pending revenue</span><strong>{loading ? "—" : amount(report.pendingRevenue)}</strong></div><div><span>Active notices</span><strong>{loading ? "—" : report.activeNotices}</strong></div><div><span>Average rating</span><strong>{loading ? "—" : Number(report.averageRating || 0).toFixed(1)} / 5</strong></div></div></div></section></main>;
}
