"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { FormError, FormSuccess } from "../../../../../components/ui/FormMessages";
import "./notices.css";

const EMPTY_FORM = {
  title: "",
  content: "",
  publishedDate: "",
  expiresDate: "",
  active: true,
};

function dateOnly(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function displayDate(value) {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";
  return new Intl.DateTimeFormat("en-LK", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function statusLabel(item) {
  if (item.hidden) return "Hidden";
  if (item.approved) return "Approved";
  return "Pending";
}

export default function NoticesPage() {
  const [notices, setNotices] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [noticeSearch, setNoticeSearch] = useState("");
  const [feedbackSearch, setFeedbackSearch] = useState("");
  const [noticeStatus, setNoticeStatus] = useState("ALL");
  const [feedbackStatus, setFeedbackStatus] = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyFeedbackId, setBusyFeedbackId] = useState(null);
  const [busyNoticeId, setBusyNoticeId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [noticeResult, feedbackResult] = await Promise.allSettled([
        apiFetch("/manager/notices"),
        apiFetch("/manager/feedback"),
      ]);

      const messages = [];
      if (noticeResult.status === "fulfilled") {
        setNotices(Array.isArray(noticeResult.value) ? noticeResult.value : []);
      } else {
        messages.push(`Notices: ${userApiError(noticeResult.reason, "Unable to load notices.")}`);
      }

      if (feedbackResult.status === "fulfilled") {
        setFeedback(Array.isArray(feedbackResult.value) ? feedbackResult.value : []);
      } else {
        messages.push(`Feedback: ${userApiError(feedbackResult.reason, "Unable to load feedback.")}`);
      }

      if (messages.length) setError(messages.join(" "));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeNotices = notices.filter((item) => item.active).length;
  const pendingFeedback = feedback.filter((item) => !item.approved && !item.hidden).length;
  const approvedFeedback = feedback.filter((item) => item.approved && !item.hidden);
  const averageRating = approvedFeedback.length
    ? (approvedFeedback.reduce((sum, item) => sum + Number(item.rating || 0), 0) / approvedFeedback.length).toFixed(1)
    : "â€”";

  const filteredNotices = useMemo(() => {
    const query = noticeSearch.trim().toLowerCase();
    return notices.filter((item) => {
      const matchesQuery = !query || `${item.title || ""} ${item.content || ""}`.toLowerCase().includes(query);
      const matchesStatus =
        noticeStatus === "ALL" ||
        (noticeStatus === "ACTIVE" && item.active) ||
        (noticeStatus === "INACTIVE" && !item.active);
      return matchesQuery && matchesStatus;
    });
  }, [notices, noticeSearch, noticeStatus]);

  const filteredFeedback = useMemo(() => {
    const query = feedbackSearch.trim().toLowerCase();
    return feedback.filter((item) => {
      const matchesQuery =
        !query ||
        `appointment ${item.appointmentId} ${item.comment || ""} ${item.rating || ""}`.toLowerCase().includes(query);
      const state = item.hidden ? "HIDDEN" : item.approved ? "APPROVED" : "PENDING";
      return matchesQuery && (feedbackStatus === "ALL" || feedbackStatus === state);
    });
  }, [feedback, feedbackSearch, feedbackStatus]);

  function openCreateForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function openEditForm(notice) {
    setEditingId(notice.id);
    setForm({
      title: notice.title || "",
      content: notice.content || "",
      publishedDate: dateOnly(notice.publishedAt),
      expiresDate: dateOnly(notice.expiresAt),
      active: Boolean(notice.active),
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function saveNotice(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (form.expiresDate && form.publishedDate && form.expiresDate < form.publishedDate) {
      setError("Expiry date cannot be earlier than the published date.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        content: form.content.trim(),
        publishedDate: form.publishedDate || null,
        expiresDate: form.expiresDate || null,
        active: form.active,
      };
      const saved = await apiFetch(
        editingId ? `/manager/notices/${editingId}` : "/manager/notices",
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify(payload),
        }
      );

      setNotices((current) =>
        editingId
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...current]
      );
      closeForm();
      setSuccess(editingId ? "Notice updated successfully." : "Notice published successfully.");
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to save the notice."));
    } finally {
      setSaving(false);
    }
  }

  async function deactivateNotice(notice) {
    if (!window.confirm(`Deactivate "${notice.title}"? It will no longer appear in public notices.`)) return;
    setError("");
    setSuccess("");
    setBusyNoticeId(notice.id);
    try {
      await apiFetch(`/manager/notices/${notice.id}`, { method: "DELETE" });
      setNotices((current) =>
        current.map((item) => (item.id === notice.id ? { ...item, active: false } : item))
      );
      setSuccess("Notice deactivated. The notice record was kept in the system.");
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to deactivate the notice."));
    } finally {
      setBusyNoticeId(null);
    }
  }

  async function moderateFeedback(item, approved, hidden) {
    setError("");
    setSuccess("");
    setBusyFeedbackId(item.id);
    try {
      const updated = await apiFetch(
        `/manager/feedback/${item.id}?approved=${approved}&hidden=${hidden}`,
        { method: "PATCH" }
      );
      setFeedback((current) => current.map((row) => (row.id === updated.id ? updated : row)));
      setSuccess(
        hidden
          ? "Feedback hidden."
          : approved
            ? "Feedback approved."
            : "Feedback returned to pending."
      );
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to update feedback."));
    } finally {
      setBusyFeedbackId(null);
    }
  }

  async function deleteFeedback(item) {
    if (!window.confirm(`Permanently delete feedback for appointment #${item.appointmentId}?`)) return;
    setError("");
    setSuccess("");
    setBusyFeedbackId(item.id);
    try {
      await apiFetch(`/manager/feedback/${item.id}`, { method: "DELETE" });
      setFeedback((current) => current.filter((row) => row.id !== item.id));
      setSuccess("Feedback permanently deleted.");
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to delete feedback."));
    } finally {
      setBusyFeedbackId(null);
    }
  }

  return (
    <main className="notices-page">
      <header className="notices-header">
        <div>
          <p className="notices-brand">MEDICHANNEL / MANAGER</p>
          <h1>Notices & Feedback</h1>
          <p>Publish hospital announcements and moderate patient feedback.</p>
        </div>
        <div className="notices-header-actions">
          <button type="button" className="notices-refresh-btn" onClick={loadData} disabled={loading}>
            {loading ? "Refreshingâ€¦" : "Refresh"}
          </button>
          <Link href="/manager/dashboard" className="notices-back">Back to Dashboard</Link>
        </div>
      </header>

      <FormError message={error} />
      <FormSuccess message={success} />

      <section className="notices-stats" aria-label="Notice and feedback summary">
        <article className="notices-stat-card">
          <span>Total notices</span>
          <strong>{notices.length}</strong>
          <small>{activeNotices} currently active</small>
        </article>
        <article className="notices-stat-card">
          <span>Pending feedback</span>
          <strong>{pendingFeedback}</strong>
          <small>Awaiting manager review</small>
        </article>
        <article className="notices-stat-card">
          <span>Approved average rating</span>
          <strong>{averageRating}<small className="notices-out-of"> / 5</small></strong>
          <small>{approvedFeedback.length} approved and visible</small>
        </article>
      </section>

      <section className="notices-content">
        <div className="notices-section-header">
          <div>
            <h2>Hospital notices</h2>
            <p>Create, edit, search, and deactivate public announcements.</p>
          </div>
          <button type="button" className="notices-add-btn" onClick={openCreateForm}>
            + Add notice
          </button>
        </div>

        {showForm && (
          <form className="notices-form" onSubmit={saveNotice}>
            <div className="notices-form-title">
              <div>
                <h3>{editingId ? "Edit notice" : "Create a notice"}</h3>
                <p>Notices are displayed to users when active and within their publication dates.</p>
              </div>
              <button type="button" className="notices-close-btn" onClick={closeForm}>Close</button>
            </div>

            <div className="notices-form-group">
              <label htmlFor="notice-title">Notice title</label>
              <input
                id="notice-title"
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                maxLength={200}
                required
              />
            </div>

            <div className="notices-form-group">
              <label htmlFor="notice-content">Notice content</label>
              <textarea
                id="notice-content"
                value={form.content}
                onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))}
                rows={5}
                maxLength={10000}
                required
              />
            </div>

            <div className="notices-form-grid">
              <div className="notices-form-group">
                <label htmlFor="notice-published">Published date</label>
                <input
                  id="notice-published"
                  type="date"
                  value={form.publishedDate}
                  onChange={(event) => setForm((current) => ({ ...current, publishedDate: event.target.value }))}
                />
              </div>
              <div className="notices-form-group">
                <label htmlFor="notice-expires">Expiry date</label>
                <input
                  id="notice-expires"
                  type="date"
                  min={form.publishedDate || undefined}
                  value={form.expiresDate}
                  onChange={(event) => setForm((current) => ({ ...current, expiresDate: event.target.value }))}
                />
              </div>
            </div>

            <label className="notices-active-option">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
              />
              Keep this notice active
            </label>

            <div className="notices-form-actions">
              <button type="submit" className="notices-add-btn" disabled={saving}>
                {saving ? "Savingâ€¦" : editingId ? "Save changes" : "Publish notice"}
              </button>
              <button type="button" className="notices-cancel-btn" onClick={closeForm} disabled={saving}>
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="notices-toolbar">
          <input
            className="notices-search"
            aria-label="Search notices"
            placeholder="Search notice title or contentâ€¦"
            value={noticeSearch}
            onChange={(event) => setNoticeSearch(event.target.value)}
          />
          <select aria-label="Filter notices by status" value={noticeStatus} onChange={(event) => setNoticeStatus(event.target.value)}>
            <option value="ALL">All notices</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        <div className="notices-list">
          {loading && notices.length === 0 ? (
            <p className="notices-empty">Loading noticesâ€¦</p>
          ) : filteredNotices.length === 0 ? (
            <p className="notices-empty">No notices match your search or filter.</p>
          ) : (
            filteredNotices.map((notice) => (
              <article className="notice-card" key={notice.id}>
                <div className="notice-card-header">
                  <div>
                    <h3>{notice.title}</h3>
                    <span className="notice-date">
                      Published: {displayDate(notice.publishedAt)} Â· Expires: {displayDate(notice.expiresAt)}
                    </span>
                  </div>
                  <span className={`notice-status ${notice.active ? "active" : "inactive"}`}>
                    {notice.active ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="notice-message">{notice.content}</p>
                <div className="notice-actions">
                  <button type="button" className="notice-edit-btn" onClick={() => openEditForm(notice)}>Edit</button>
                  {notice.active && (
                    <button
                      type="button"
                      className="notice-delete-btn"
                      disabled={busyNoticeId === notice.id}
                      onClick={() => deactivateNotice(notice)}
                    >
                      {busyNoticeId === notice.id ? "Workingâ€¦" : "Deactivate"}
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <section className="notices-content">
        <div className="notices-section-header">
          <div>
            <h2>Patient feedback</h2>
            <p>Review ratings and comments. Hidden feedback is not shown publicly.</p>
          </div>
        </div>

        <div className="notices-toolbar">
          <input
            className="notices-search"
            aria-label="Search feedback"
            placeholder="Search comments or appointment numberâ€¦"
            value={feedbackSearch}
            onChange={(event) => setFeedbackSearch(event.target.value)}
          />
          <select aria-label="Filter feedback by status" value={feedbackStatus} onChange={(event) => setFeedbackStatus(event.target.value)}>
            <option value="ALL">All feedback</option>
            <option value="PENDING">Pending review</option>
            <option value="APPROVED">Approved</option>
            <option value="HIDDEN">Hidden</option>
          </select>
        </div>

        <div className="notices-list">
          {loading && feedback.length === 0 ? (
            <p className="notices-empty">Loading feedbackâ€¦</p>
          ) : filteredFeedback.length === 0 ? (
            <p className="notices-empty">No feedback matches your search or filter.</p>
          ) : (
            filteredFeedback.map((item) => (
              <article className="notice-card feedback-card" key={item.id}>
                <div className="notice-card-header">
                  <div>
                    <h3>Appointment #{item.appointmentId}</h3>
                    <span className="notice-date">Submitted: {displayDate(item.createdAt)}</span>
                  </div>
                  <span className={`notice-status ${item.hidden ? "inactive" : item.approved ? "active" : "pending"}`}>
                    {statusLabel(item)}
                  </span>
                </div>
                <div className="feedback-rating" aria-label={`${item.rating} out of 5 stars`}>
                  <span>{"â˜…".repeat(Math.max(0, Math.min(5, Number(item.rating) || 0)))}{"â˜†".repeat(5 - Math.max(0, Math.min(5, Number(item.rating) || 0)))}</span>
                  <strong>{item.rating}/5</strong>
                </div>
                <p className="notice-message">{item.comment || "No written comment was provided."}</p>
                <div className="notice-actions">
                  {!item.approved && !item.hidden && (
                    <button
                      type="button"
                      className="notice-edit-btn"
                      disabled={busyFeedbackId === item.id}
                      onClick={() => moderateFeedback(item, true, false)}
                    >
                      Approve
                    </button>
                  )}
                  {!item.hidden ? (
                    <button
                      type="button"
                      className="notice-toggle-btn"
                      disabled={busyFeedbackId === item.id}
                      onClick={() => moderateFeedback(item, item.approved, true)}
                    >
                      Hide
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="notice-edit-btn"
                      disabled={busyFeedbackId === item.id}
                      onClick={() => moderateFeedback(item, item.approved, false)}
                    >
                      Unhide
                    </button>
                  )}
                  {item.approved && !item.hidden && (
                    <button
                      type="button"
                      className="notice-toggle-btn"
                      disabled={busyFeedbackId === item.id}
                      onClick={() => moderateFeedback(item, false, false)}
                    >
                      Return to pending
                    </button>
                  )}
                  <button
                    type="button"
                    className="notice-delete-btn"
                    disabled={busyFeedbackId === item.id}
                    onClick={() => deleteFeedback(item)}
                  >
                    {busyFeedbackId === item.id ? "Workingâ€¦" : "Delete"}
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}