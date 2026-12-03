"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { FormError, FormSuccess } from "../../../../../components/ui/FormMessages";
import "./payments.css";

const emptyForm = { appointmentId: "", amount: "", paymentMethod: "CASH", paymentStatus: "PENDING" };

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadPayments() {
    setLoading(true); setError("");
    try { setPayments(await apiFetch("/manager/payments")); }
    catch (requestError) { setError(userApiError(requestError, "Unable to load payments.")); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadPayments(); }, []);

  async function savePayment(event) {
    event.preventDefault(); setError(""); setSuccess("");
    if (!form.appointmentId || !form.amount) { setError("Appointment ID and amount are required."); return; }
    setSaving(true);
    try {
      const saved = await apiFetch("/manager/payments", { method: "POST", body: JSON.stringify({ appointmentId: Number(form.appointmentId), amount: Number(form.amount), paymentMethod: form.paymentStatus === "PAID" ? form.paymentMethod : null, paymentStatus: form.paymentStatus }) });
      setPayments((current) => [saved, ...current]); setForm(emptyForm); setSuccess("Payment recorded successfully.");
    } catch (requestError) { setError(userApiError(requestError, "Unable to record the payment.")); }
    finally { setSaving(false); }
  }

  async function updateStatus(item, status) {
    setError(""); setSuccess("");
    try {
      const updated = await apiFetch(`/manager/payments/${item.id}`, { method: "PUT", body: JSON.stringify({ appointmentId: item.appointmentId, amount: item.amount, paymentMethod: status === "PAID" ? (item.paymentMethod || "CASH") : null, paymentStatus: status }) });
      setPayments((current) => current.map((row) => row.id === updated.id ? updated : row)); setSuccess("Payment status updated.");
    } catch (requestError) { setError(userApiError(requestError, "Unable to update payment status.")); }
  }

  const filtered = useMemo(() => payments.filter((item) => `${item.id} ${item.appointmentId} ${item.paymentStatus}`.toLowerCase().includes(search.toLowerCase()) && (filterStatus === "ALL" || item.paymentStatus === filterStatus)), [payments, search, filterStatus]);
  const paid = payments.filter((item) => item.paymentStatus === "PAID");
  const pending = payments.filter((item) => item.paymentStatus === "PENDING");
  const amount = (value) => `Rs. ${Number(value || 0).toLocaleString("en-LK", { minimumFractionDigits: 2 })}`;

  return <main className="payment-page"><header className="payment-header"><div><p className="payment-brand">MEDICHANNEL / MANAGER</p><h1>Payment Management</h1><p>Manage real payment records stored against appointments.</p></div><Link href="/manager/dashboard" className="payment-back">Back to Dashboard</Link></header><section className="payment-stats"><div className="payment-stat-card"><span>Total Payments</span><strong>{payments.length}</strong></div><div className="payment-stat-card"><span>Total Revenue</span><strong>{amount(paid.reduce((sum, item) => sum + Number(item.amount), 0))}</strong></div><div className="payment-stat-card"><span>Pending Amount</span><strong>{amount(pending.reduce((sum, item) => sum + Number(item.amount), 0))}</strong></div><div className="payment-stat-card"><span>Paid Payments</span><strong>{paid.length}</strong></div><div className="payment-stat-card"><span>Pending Payments</span><strong>{pending.length}</strong></div></section><section className="payment-panel"><h2>Record Payment</h2><FormError message={error} /><FormSuccess message={success} /><form className="payment-form" onSubmit={savePayment}><div className="payment-field"><label>Appointment ID</label><input type="number" min="1" value={form.appointmentId} onChange={(event) => setForm({ ...form, appointmentId: event.target.value })} required /></div><div className="payment-field"><label>Amount (LKR)</label><input type="number" min="0" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required /></div><div className="payment-field"><label>Status</label><select value={form.paymentStatus} onChange={(event) => setForm({ ...form, paymentStatus: event.target.value })}><option value="PENDING">Pending</option><option value="PAID">Paid</option></select></div><div className="payment-field"><label>Method</label><select value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })}><option value="CASH">Cash</option><option value="CARD">Card</option></select></div><div className="payment-form-actions"><button type="submit" className="payment-primary-button" disabled={saving}>{saving ? "Saving..." : "Record Payment"}</button></div></form></section><section className="payment-panel"><div className="payment-list-heading"><div><h2>Payment Records</h2><p>Loaded from PostgreSQL.</p></div><div className="payment-filters"><input className="payment-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search appointment or payment ID..." /><select className="payment-status-filter" value={filterStatus} onChange={(event) => setFilterStatus(event.target.value)}><option value="ALL">All</option><option value="PAID">Paid</option><option value="PENDING">Pending</option></select></div></div><div className="payment-table-wrapper"><table className="payment-table"><thead><tr><th>Payment ID</th><th>Appointment ID</th><th>Amount</th><th>Method</th><th>Created</th><th>Status</th><th>Update</th></tr></thead><tbody>{loading ? <tr><td colSpan="7" className="payment-empty">Loading payments...</td></tr> : filtered.map((item) => <tr key={item.id}><td><strong>#{item.id}</strong></td><td>#{item.appointmentId}</td><td>{amount(item.amount)}</td><td>{item.paymentMethod || "—"}</td><td>{item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-LK") : "—"}</td><td><span className={`payment-status ${item.paymentStatus.toLowerCase()}`}>{item.paymentStatus}</span></td><td><select className="payment-status-select" value={item.paymentStatus} onChange={(event) => updateStatus(item, event.target.value)}><option value="PENDING">Pending</option><option value="PAID">Paid</option></select></td></tr>)}{!loading && filtered.length === 0 && <tr><td colSpan="7" className="payment-empty">No payment records found.</td></tr>}</tbody></table></div></section></main>;
}
