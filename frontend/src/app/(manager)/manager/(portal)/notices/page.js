"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { FormError, FormSuccess } from "../../../../../components/ui/FormMessages";
import "./notices.css";

const emptyForm = { title: "", content: "", publishedDate: "", expiresDate: "", active: true };

export default function NoticesPage() {
  const [notices, setNotices] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    setLoading(true); setError("");
    try { const [noticeRows, feedbackRows] = await Promise.all([apiFetch("/manager/notices"), apiFetch("/manager/feedback")]); setNotices(noticeRows); setFeedback(feedbackRows); }
    catch (requestError) { setError(userApiError(requestError, "Unable to load notices and feedback.")); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadData(); }, []);
  // Notice dates are persisted at UTC midnight; keep date-only editing in UTC
  // instead of slicing a timestamp into a different calendar date.
  const dateOnly = (value) => value ? new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value)) : "";
  const filtered = useMemo(() => notices.filter((notice) => `${notice.title} ${notice.content}`.toLowerCase().includes(search.toLowerCase())), [notices, search]);

  async function saveNotice(event) {
    event.preventDefault(); setError(""); setSuccess("");
    try { const saved = await apiFetch(editingId ? `/manager/notices/${editingId}` : "/manager/notices", { method: editingId ? "PUT" : "POST", body: JSON.stringify(form) }); setNotices((current) => editingId ? current.map((item) => item.id === saved.id ? saved : item) : [saved, ...current]); setForm(emptyForm); setEditingId(null); setShowForm(false); setSuccess("Notice saved successfully."); }
    catch (requestError) { setError(userApiError(requestError, "Unable to save the notice.")); }
  }

  async function deactivateNotice(id) {
    setError("");
    try { await apiFetch(`/manager/notices/${id}`, { method: "DELETE" }); setNotices((current) => current.map((item) => item.id === id ? { ...item, active: false } : item)); setSuccess("Notice deactivated."); }
    catch (requestError) { setError(userApiError(requestError, "Unable to deactivate the notice.")); }
  }

  async function moderateFeedback(item, approved, hidden) {
    try { const updated = await apiFetch(`/manager/feedback/${item.id}?approved=${approved}&hidden=${hidden}`, { method: "PATCH" }); setFeedback((current) => current.map((row) => row.id === updated.id ? updated : row)); }
    catch (requestError) { setError(userApiError(requestError, "Unable to update feedback.")); }
  }

  async function deleteFeedback(item) {
    if (!window.confirm(`Delete feedback for appointment #${item.appointmentId}?`)) return;
    try { await apiFetch(`/manager/feedback/${item.id}`, { method: "DELETE" }); setFeedback((current) => current.filter((row) => row.id !== item.id)); setSuccess("Feedback deleted."); }
    catch (requestError) { setError(userApiError(requestError, "Unable to delete feedback.")); }
  }

  return <main className="notices-page"><header className="notices-header"><div><p className="notices-brand">MEDICHANNEL / MANAGER</p><h1>Notices & Feedback</h1><p>Manage real hospital notices and moderate patient feedback.</p></div><Link href="/manager/dashboard" className="notices-back">Back to Dashboard</Link></header><section className="notices-stats"><div className="notices-stat-card"><span>Total Notices</span><h2>{notices.length}</h2></div><div className="notices-stat-card"><span>Active Notices</span><h2>{notices.filter((item) => item.active).length}</h2></div><div className="notices-stat-card"><span>Feedback Items</span><h2>{feedback.length}</h2></div></section><section className="notices-content"><div className="notices-section-header"><div><h2>Hospital Notices</h2><p>Loaded from PostgreSQL.</p></div><button className="notices-add-btn" onClick={() => { setEditingId(null); setForm(emptyForm); setShowForm((value) => !value); }}>{showForm ? "Close" : "+ Add Notice"}</button></div><FormError message={error} /><FormSuccess message={success} />{showForm && <form className="notices-form" onSubmit={saveNotice}><h3>{editingId ? "Edit Notice" : "Add New Notice"}</h3><div className="notices-form-group"><label>Notice Title</label><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength={200} required /></div><div className="notices-form-group"><label>Notice Content</label><textarea value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} rows="4" required /></div><div className="notices-form-grid"><div className="notices-form-group"><label>Published Date</label><input type="date" value={form.publishedDate} onChange={(event) => setForm({ ...form, publishedDate: event.target.value })} /></div><div className="notices-form-group"><label>Expiry Date</label><input type="date" value={form.expiresDate} onChange={(event) => setForm({ ...form, expiresDate: event.target.value })} /></div></div><div className="notices-form-actions"><button type="submit" className="notices-add-btn">Save Notice</button><button type="button" className="notices-cancel-btn" onClick={() => setShowForm(false)}>Cancel</button></div></form>}<input className="notices-search" placeholder="Search notices..." value={search} onChange={(event) => setSearch(event.target.value)} /><div className="notices-list">{loading ? <p className="notices-empty">Loading notices...</p> : filtered.map((notice) => <div className="notice-card" key={notice.id}><div className="notice-card-header"><div><h3>{notice.title}</h3><span className="notice-date">{dateOnly(notice.publishedAt) || "Not published"}</span></div><span className={`notice-status ${notice.active ? "active" : "inactive"}`}>{notice.active ? "Active" : "Inactive"}</span></div><p className="notice-message">{notice.content}</p><div className="notice-actions"><button className="notice-edit-btn" onClick={() => { setEditingId(notice.id); setForm({ title: notice.title, content: notice.content, publishedDate: dateOnly(notice.publishedAt), expiresDate: dateOnly(notice.expiresAt), active: notice.active }); setShowForm(true); }}>Edit</button>{notice.active && <button className="notice-delete-btn" onClick={() => deactivateNotice(notice.id)}>Deactivate</button>}</div></div>)}{!loading && filtered.length === 0 && <p className="notices-empty">No notices found.</p>}</div></section><section className="notices-content"><div className="notices-section-header"><div><h2>Patient Feedback</h2><p>Approve, hide, or delete patient feedback.</p></div></div><div className="notices-list">{feedback.length === 0 ? <p className="notices-empty">No feedback found.</p> : feedback.map((item) => <div className="notice-card" key={item.id}><div className="notice-card-header"><h3>Appointment #{item.appointmentId} · {item.rating}/5</h3><span className={`notice-status ${item.hidden ? "inactive" : item.approved ? "active" : "pending"}`}>{item.hidden ? "Hidden" : item.approved ? "Approved" : "Pending"}</span></div><p className="notice-message">{item.comment || "No comment provided."}</p><div className="notice-actions"><button className="notice-edit-btn" onClick={() => moderateFeedback(item, true, false)}>Approve</button><button className="notice-toggle-btn" onClick={() => moderateFeedback(item, item.approved, true)}>Hide</button><button className="notice-delete-btn" onClick={() => deleteFeedback(item)}>Delete</button></div></div>)}</div></section></main>;
}
