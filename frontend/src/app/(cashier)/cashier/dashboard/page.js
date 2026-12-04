"use client";

import { useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../lib/api";
import LogoutButton from "../../../../components/layout/LogoutButton";
import RoleNotifications from "../../../../components/layout/RoleNotifications";

const emptyForm = { appointmentId: "", amount: "", paymentMethod: "CASH", paymentStatus: "PAID" };

/** Cashier workspace backed by payment records, live cash balance and notifications. */
export default function CashierDashboardPage() {
  const [balance, setBalance] = useState(null);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setError("");
    try {
      const [nextBalance, nextPayments, nextNotifications] = await Promise.all([
        apiFetch("/cashier/balance"),
        apiFetch("/cashier/payments"),
        apiFetch("/notifications/mine")
      ]);
      setBalance(nextBalance);
      setPayments(nextPayments);
      setNotifications(nextNotifications);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load cashier records."));
    }
  }

  useEffect(() => { load(); }, []);

  async function recordPayment(event) {
    event.preventDefault();
    setSaving(true); setError("");
    try {
      const saved = await apiFetch("/cashier/payments", {
        method: "POST",
        body: JSON.stringify({ appointmentId: Number(form.appointmentId), amount: Number(form.amount), paymentMethod: form.paymentStatus === "PAID" ? form.paymentMethod : null, paymentStatus: form.paymentStatus })
      });
      setPayments((current) => [saved, ...current]);
      setForm(emptyForm);
      await load();
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to record this payment."));
    } finally { setSaving(false); }
  }

  async function updatePayment(item, paymentStatus) {
    try {
      const updated = await apiFetch(`/cashier/payments/${item.id}`, {
        method: "PUT",
        body: JSON.stringify({ appointmentId: item.appointmentId, amount: item.amount, paymentMethod: paymentStatus === "PAID" ? (item.paymentMethod || "CASH") : null, paymentStatus })
      });
      setPayments((current) => current.map((row) => row.id === updated.id ? updated : row));
      await load();
    } catch (requestError) { setError(userApiError(requestError, "Unable to update this payment.")); }
  }

  const amount = (value) => `Rs. ${Number(value || 0).toLocaleString("en-LK", { minimumFractionDigits: 2 })}`;

  return <main className="min-h-screen bg-slate-50 px-6 py-8 text-slate-900 md:px-12"><header className="mb-8 flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold tracking-[0.25em] text-teal-700">MEDICHANNEL / CASHIER</p><h1 className="mt-2 text-3xl font-semibold">Cashier workspace</h1><p className="mt-2 text-slate-600">Record payments and monitor the live cash balance.</p></div><LogoutButton className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-60" /></header>{error && <div className="mb-5 rounded-lg bg-rose-50 p-4 text-rose-700">{error}</div>}<RoleNotifications notifications={notifications} setNotifications={setNotifications} tone="amber" /><section className="grid gap-4 md:grid-cols-3"><div className="rounded-2xl bg-white p-5 shadow-sm"><span className="text-sm text-slate-500">Current cash balance</span><strong className="mt-2 block text-2xl text-teal-700">{balance ? amount(balance.currentCashBalance) : "Loading..."}</strong></div><div className="rounded-2xl bg-white p-5 shadow-sm"><span className="text-sm text-slate-500">Cash collected today</span><strong className="mt-2 block text-2xl">{balance ? amount(balance.todayCashCollected) : "Loading..."}</strong></div><div className="rounded-2xl bg-white p-5 shadow-sm"><span className="text-sm text-slate-500">Payment records</span><strong className="mt-2 block text-2xl">{payments.length}</strong></div></section><section className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]"><form onSubmit={recordPayment} className="rounded-2xl bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">Record payment</h2><div className="mt-4 space-y-3"><label className="block text-sm font-semibold">Appointment ID<input className="mt-1 w-full rounded-lg border p-2" type="number" min="1" required value={form.appointmentId} onChange={(event) => setForm({ ...form, appointmentId: event.target.value })} /></label><label className="block text-sm font-semibold">Amount (LKR)<input className="mt-1 w-full rounded-lg border p-2" type="number" min="0.01" step="0.01" required value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label><label className="block text-sm font-semibold">Status<select className="mt-1 w-full rounded-lg border p-2" value={form.paymentStatus} onChange={(event) => setForm({ ...form, paymentStatus: event.target.value })}><option value="PAID">Paid</option><option value="PENDING">Pending</option></select></label><label className="block text-sm font-semibold">Method<select className="mt-1 w-full rounded-lg border p-2" value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })}><option value="CASH">Cash</option><option value="CARD">Card</option></select></label><button className="w-full rounded-lg bg-teal-700 px-4 py-3 font-semibold text-white disabled:opacity-50" disabled={saving}>{saving ? "Saving..." : "Record payment"}</button></div></form><div className="rounded-2xl bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">Payment records</h2><div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b text-slate-500"><th className="p-2">Payment</th><th className="p-2">Appointment</th><th className="p-2">Amount</th><th className="p-2">Method</th><th className="p-2">Status</th></tr></thead><tbody>{payments.map((item) => <tr className="border-b" key={item.id}><td className="p-2">#{item.id}</td><td className="p-2">#{item.appointmentId}</td><td className="p-2">{amount(item.amount)}</td><td className="p-2">{item.paymentMethod || "—"}</td><td className="p-2"><select className="rounded border p-1" value={item.paymentStatus} onChange={(event) => updatePayment(item, event.target.value)}><option value="PENDING">Pending</option><option value="PAID">Paid</option></select></td></tr>)}{payments.length === 0 && <tr><td colSpan="5" className="p-4 text-slate-500">No payments found.</td></tr>}</tbody></table></div></div></section></main>;
}
