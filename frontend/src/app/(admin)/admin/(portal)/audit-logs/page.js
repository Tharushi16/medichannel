
"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { FormError } from "../../../../../components/ui/FormMessages";
import "./audit-logs.css";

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

  if (Number.isNaN(date.getTime())) {
    return { date: "—", time: "—" };
  }

  return {
    date: new Intl.DateTimeFormat("en-LK", {
      timeZone: "Asia/Colombo",
      year: "numeric",
      month: "short",
      day: "2-digit",
    }).format(date),
    time: new Intl.DateTimeFormat("en-LK", {
      timeZone: "Asia/Colombo",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(date),
  };
}

function formatResource(log) {
  const parts = [
    log.entityType,
    log.entityId ? `#${log.entityId}` : "",
  ].filter(Boolean);

  return parts.length ? parts.join(" ") : "System event";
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
  const [pageData, setPageData] = useState({
    totalElements: 0,
    totalPages: 0,
    size: PAGE_SIZE,
  });
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");

  const loadLogs = useCallback(async (signal) => {
    setLoading(true);
    setError("");

    const query = new URLSearchParams({
      page: String(page),
      size: String(PAGE_SIZE),
    });

    if (search) {
      query.set("search", search);
    }

    try {
      const result = await apiFetch(
        `/admin/audit-logs?${query.toString()}`,
        { signal }
      );

      if (signal?.aborted) return;

      setLogs(
        Array.isArray(result?.content) ? result.content : []
      );

      setPageData({
        totalElements: Number(result?.totalElements || 0),
        totalPages: Number(result?.totalPages || 0),
        size: Number(result?.size || PAGE_SIZE),
      });
    } catch (requestError) {
      if (
        signal?.aborted ||
        requestError?.name === "AbortError"
      ) {
        return;
      }

      setError(
        userApiError(
          requestError,
          "Unable to load audit logs."
        )
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [page, search, refreshKey]);

  useEffect(() => {
    const controller = new AbortController();

    loadLogs(controller.signal);

    return () => {
      controller.abort();
    };
  }, [loadLogs]);

  function submitSearch(event) {
    event.preventDefault();
    setPage(0);
    setSearch(searchInput.trim());
  }

  function clearSearch() {
    setSearchInput("");
    setSearch("");
    setPage(0);
  }

  const latestActivity = logs.length
    ? formatDateTime(logs[0].createdAt).date
    : "—";

  const totalPages = Math.max(pageData.totalPages, 1);

  return (
    <main className="audit-page">
      <header className="audit-header">
        <div>
          <p className="audit-brand">MEDICHANNEL / ADMINISTRATION</p>
          <h1>Audit Logs</h1>
          <p>Read-only history of recorded system activities.</p>
        </div>

        <button
          type="button"
          className="audit-refresh-button"
          onClick={() => setRefreshKey((value) => value + 1)}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh records"}
        </button>
      </header>

      <section className="audit-summary" aria-label="Audit log summary">
        <article className="audit-card">
          <span>Total matching activities</span>
          <strong>{pageData.totalElements.toLocaleString("en-LK")}</strong>
        </article>

        <article className="audit-card">
          <span>Records on this page</span>
          <strong>{logs.length}</strong>
        </article>

        <article className="audit-card">
          <span>Current page</span>
          <strong>{page + 1} / {totalPages}</strong>
        </article>

        <article className="audit-card">
          <span>Latest activity on this page</span>
          <strong className="audit-latest-date">{latestActivity}</strong>
        </article>
      </section>

      <section className="audit-list-section">
        <div className="audit-section-heading">
          <div>
            <h2>Activity records</h2>
            <p>
              Records are displayed newest first. Audit entries cannot be edited or deleted here.
            </p>
          </div>
        </div>

        <form className="audit-controls" onSubmit={submitSearch}>
          <label className="sr-only" htmlFor="audit-search">
            Search action, entity type, entity ID or source IP
          </label>

          <input
            id="audit-search"
            type="search"
            maxLength={100}
            placeholder="Search action, entity type, entity ID or IP address..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />

          <button
            type="submit"
            className="audit-search-button"
            disabled={loading}
          >
            Search
          </button>

          {search && (
            <button
              type="button"
              className="audit-clear-button"
              onClick={clearSearch}
              disabled={loading}
            >
              Clear
            </button>
          )}
        </form>

        <FormError message={error} />

        <div className="audit-table-wrapper">
          <table className="audit-table">
            <thead>
              <tr>
                <th>Performed by</th>
                <th>Action</th>
                <th>Affected resource</th>
                <th>Source IP</th>
                <th>Date (Sri Lanka)</th>
                <th>Time</th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td colSpan={6} className="audit-empty">
                    Loading audit records...
                  </td>
                </tr>
              )}

              {!loading && !error && logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="audit-empty">
                    No audit records found.
                  </td>
                </tr>
              )}

              {!loading && logs.map((log) => {
                const dateTime = formatDateTime(log.createdAt);

                return (
                  <tr key={log.id}>
                    <td>
                      {log.actorUserId
                        ? `User #${log.actorUserId}`
                        : "System"}
                    </td>
                    <td>
                      <span className="audit-action">
                        {formatAction(log.action)}
                      </span>
                    </td>
                    <td>{formatResource(log)}</td>
                    <td className="audit-ip">
                      {formatIpAddress(log.ipAddress)}
                    </td>
                    <td>{dateTime.date}</td>
                    <td>{dateTime.time}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <footer className="audit-pagination">
          <span>
            Showing {logs.length ? page * PAGE_SIZE + 1 : 0}
            {"–"}
            {page * PAGE_SIZE + logs.length}
            {" "}of{" "}
            {pageData.totalElements}
          </span>

          <div className="audit-pagination-actions">
            <button
              type="button"
              onClick={() =>
                setPage((current) => Math.max(0, current - 1))
              }
              disabled={loading || page === 0}
            >
              Previous
            </button>

            <span>Page {page + 1} of {totalPages}</span>

            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={
                loading ||
                page + 1 >= pageData.totalPages
              }
            >
              Next
            </button>
          </div>
        </footer>
      </section>
    </main>
  );
}
