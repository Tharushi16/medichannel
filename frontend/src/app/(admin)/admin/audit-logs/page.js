"use client";

import { useEffect, useState } from "react";
import "./audit-logs.css";
import { apiFetch, userApiError } from "../../../../lib/api";
import { FormError } from "../../../../components/ui/FormMessages";

const PAGE_SIZE = 25;

function formatAction(action) {
  return String(action || "Unknown action")
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatDateTime(value) {
  if (!value) return { date: "—", time: "—" };

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { date: "—", time: "—" };

  return {
    date: new Intl.DateTimeFormat("en-LK", {
      year: "numeric",
      month: "short",
      day: "2-digit"
    }).format(date),
    time: new Intl.DateTimeFormat("en-LK", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }).format(date)
  };
}

function formatDetails(log) {
  const entity = [log.entityType, log.entityId].filter(Boolean).join(" #");
  return entity ? entity : "System event";
}

function formatIpAddress(value) {
  if (!value) return "—";
  if (value === "0:0:0:0:0:0:0:1") return "::1 (local)";
  if (value === "0:0:0:0:0:0:0:0") return ":: (local)";
  return value;
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [pageData, setPageData] = useState({ totalElements: 0, totalPages: 0, size: PAGE_SIZE });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");

    const query = new URLSearchParams({ page: String(page), size: String(PAGE_SIZE) });
    if (search) query.set("search", search);

    // Audit records are loaded from the secured backend; there is no local
    // sample data because audit history must remain an accurate database view.
    apiFetch(`/admin/audit-logs?${query.toString()}`)
      .then((result) => {
        if (!mounted) return;
        setLogs(result.content || []);
        setPageData({
          totalElements: result.totalElements || 0,
          totalPages: result.totalPages || 0,
          size: result.size || PAGE_SIZE
        });
      })
      .catch((requestError) => {
        if (mounted) setError(userApiError(requestError, "Unable to load audit logs."));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [page, search]);

  function submitSearch(event) {
    event.preventDefault();
    setPage(0);
    setSearch(searchInput.trim());
  }

  const latestActivity = logs.length > 0 ? formatDateTime(logs[0].createdAt).date : "—";

  return (
    <main className="audit-page">
      <header className="audit-header">
        <div>
          <p className="audit-brand">MEDICHANNEL / ADMIN</p>
          <h1>Audit Logs</h1>
          <p>Monitor and review recorded system activities.</p>
        </div>
        <a href="/admin/dashboard" className="audit-back">Back to Dashboard</a>
      </header>

      <section className="audit-summary">
        <div className="audit-card"><span>Total Activities</span><h2>{pageData.totalElements}</h2></div>
        <div className="audit-card"><span>Records on Page</span><h2>{logs.length}</h2></div>
        <div className="audit-card"><span>Current Page</span><h2>{page + 1}</h2></div>
        <div className="audit-card"><span>Latest Activity</span><h2>{latestActivity}</h2></div>
      </section>

      <section className="audit-list-section">
        <h2>Activity Records</h2>
        <form className="audit-controls" onSubmit={submitSearch}>
          <label className="sr-only" htmlFor="audit-search">Search audit records</label>
          <input id="audit-search" type="search" placeholder="Search action, entity, ID or IP address..." value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
          <button type="submit" className="audit-search-button">Search</button>
          {search && <button type="button" className="audit-clear-button" onClick={() => { setSearchInput(""); setSearch(""); setPage(0); }}>Clear</button>}
        </form>
        <FormError message={error} />

        <div className="audit-table-wrapper">
          <table className="audit-table">
            <thead>
              <tr><th>Performed By</th><th>Action</th><th>Affected Resource</th><th>Source IP</th><th>Date</th><th>Time</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="6" className="audit-empty">Loading audit records...</td></tr>}
              {!loading && logs.length === 0 && <tr><td colSpan="6" className="audit-empty">No audit records found.</td></tr>}
              {!loading && logs.map((log) => {
                const dateTime = formatDateTime(log.createdAt);
                return (
                  <tr key={log.id}>
                    <td>{log.actorUserId ? `User #${log.actorUserId}` : "System"}</td>
                    <td>{formatAction(log.action)}</td>
                    <td>{formatDetails(log)}</td>
                    <td>{formatIpAddress(log.ipAddress)}</td>
                    <td>{dateTime.date}</td>
                    <td>{dateTime.time}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="audit-pagination">
          <button type="button" onClick={() => setPage((current) => current - 1)} disabled={loading || page === 0}>Previous</button>
          <span>Page {page + 1} of {Math.max(pageData.totalPages, 1)}</span>
          <button type="button" onClick={() => setPage((current) => current + 1)} disabled={loading || page + 1 >= pageData.totalPages}>Next</button>
        </div>
      </section>
    </main>
  );
}
