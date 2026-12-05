
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  CalendarDays,
  Stethoscope,
  Video,
  Hospital,
  ArrowLeft,
  SlidersHorizontal,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { apiFetch, userApiError } from "../../../../../../lib/api";
import { readableStatus } from "../../../../../../lib/patient";

import "./book_appointment.css";

const ACTIVE_SESSION_STATUSES = ["SCHEDULED", "OPEN", "IN_PROGRESS"];

const LOW_SLOT_THRESHOLD = 3;

/* ---------- Helpers ---------- */

function getRemainingSlots(session) {
  const capacity = Number(session.maxPatients);

  if (!Number.isFinite(capacity) || capacity <= 0) return null;

  const bookedCount =
    session.bookedCount ??
    session.appointmentCount ??
    session.totalBooked ??
    session.currentBookings;

  if (bookedCount !== undefined && bookedCount !== null) {
    return Math.max(0, capacity - Number(bookedCount));
  }

  if (session.nextAppointmentNumber != null) {
    return Math.max(
      0,
      capacity - (Number(session.nextAppointmentNumber) - 1)
    );
  }

  return null;
}

function getCapacityInfo(session) {
  const capacity = Number(session.maxPatients);
  const remaining = getRemainingSlots(session);

  if (remaining === null) {
    return {
      level: "unknown",
      percent: 0,
      text: "Availability not confirmed",
    };
  }

  const percent = Math.min(
    100,
    Math.round(((capacity - remaining) / capacity) * 100)
  );

  if (remaining === 0) {
    return { level: "full", percent, text: "Fully booked" };
  }

  if (remaining <= LOW_SLOT_THRESHOLD) {
    return {
      level: "low",
      percent,
      text: `Only ${remaining} left`,
    };
  }

  return {
    level: "ok",
    percent,
    text: `${remaining} slots open`,
  };
}

function formatFee(session, doctor) {
  const fee = session.consultationFee ?? doctor?.consultationFee ?? 0;

  return Number(fee).toLocaleString("en-LK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

/* Format a time without displaying its date. */
function formatTimeValue(value, timeZone) {
  if (!value) return "";

  const timeString = String(value).trim();

  // Handles database TIME values such as 02:30:00.
  const timeMatch = timeString.match(
    /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/
  );

  if (timeMatch) {
    const hours = Number(timeMatch[1]);
    const minutes = timeMatch[2];

    const period = hours >= 12 ? "PM" : "AM";
    const hour12 = hours % 12 || 12;

    return `${String(hour12).padStart(2, "0")}:${minutes} ${period}`;
  }

  // Handles full date-time values as a fallback.
  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) return "";

  return parsedDate.toLocaleTimeString("en-LK", {
    timeZone: timeZone || "Asia/Colombo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

/* Display only the session start and end times. */
function formatSessionTime(session, timeZone) {
  const start = formatTimeValue(
    session.startTime ?? session.startAt,
    timeZone
  );

  const end = formatTimeValue(
    session.endTime ?? session.endAt,
    timeZone
  );

  if (start && end) {
    return `${start} – ${end}`;
  }

  return start || end || "Time unavailable";
}

function formatGroupDate(value) {
  if (!value || value === "Unscheduled") return "Date not set";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-LK", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getChipParts(value) {
  const date = new Date(`${value}T00:00:00`);

  return {
    weekday: date.toLocaleDateString("en-LK", {
      weekday: "short",
    }),
    month: date.toLocaleDateString("en-LK", {
      month: "short",
    }),
    day: date.toLocaleDateString("en-LK", {
      day: "numeric",
    }),
  };
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function SessionTypeIcon({ type }) {
  return type === "ONLINE" ? (
    <Video size={16} />
  ) : (
    <Hospital size={16} />
  );
}

/* ---------- Session row ---------- */

function SessionRow({ session, timeZone, onSelect }) {
  const { level, percent, text } = getCapacityInfo(session);
  const full = level === "full";

  return (
    <li className="slot-row">
      <p className="slot-time">
        {formatSessionTime(session, timeZone)}
      </p>

      <div className="slot-doctor">
        <h4>{session.doctor.fullName || "Doctor"}</h4>
        <p>
          {session.doctor.specialisationName || "Medical specialist"}
        </p>
      </div>

      <p className="slot-type">
        <SessionTypeIcon type={session.sessionType} />
        {readableStatus(session.sessionType)}
      </p>

      <div className="slot-capacity">
        {level !== "unknown" && (
          <div
            className="capacity-meter"
            data-level={level}
            role="meter"
            aria-label="Slots filled"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <span style={{ width: `${percent}%` }} />
          </div>
        )}

        <span className="capacity-text" data-level={level}>
          {text}
        </span>
      </div>

      <p className="slot-fee">
        <span className="fee-currency">LKR</span>{" "}
        {formatFee(session, session.doctor)}
      </p>

      <button
        type="button"
        className="slot-action"
        disabled={full}
        onClick={() => onSelect(session.id)}
      >
        {full ? "Fully booked" : "Book this session"}
      </button>
    </li>
  );
}

/* ---------- Page ---------- */

export default function BookAppointmentPage() {
  const router = useRouter();

  const [doctors, setDoctors] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [search, setSearch] = useState("");
  const [specialisation, setSpecialisation] = useState("");
  const [date, setDate] = useState("");
  const [sessionType, setSessionType] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("");

  const [timeZone, setTimeZone] = useState("Asia/Colombo");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* Load doctors, sessions and patient information. */
  useEffect(() => {
    let active = true;

    async function loadBookingData() {
      setLoading(true);
      setError("");

      try {
        const [doctorData, sessionData, patient] = await Promise.all([
          apiFetch("/doctors/public"),
          apiFetch("/sessions"),
          apiFetch("/patients/me"),
        ]);

        if (!active) return;

        setDoctors(Array.isArray(doctorData) ? doctorData : []);
        setSessions(Array.isArray(sessionData) ? sessionData : []);

        setTimeZone(patient?.timeZone || "Asia/Colombo");

        const params = new URLSearchParams(window.location.search);
        setDoctorFilter(params.get("doctorId") || "");
      } catch (requestError) {
        if (active) {
          setError(
            userApiError(
              requestError,
              "Unable to load doctors and sessions. Please try again."
            )
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadBookingData();

    return () => {
      active = false;
    };
  }, []);

  /* Get unique specialisations. */
  const specialisations = useMemo(() => {
    const unique = new Map();

    doctors.forEach((doctor) => {
      if (doctor.specialisationId && doctor.specialisationName) {
        unique.set(
          doctor.specialisationId,
          doctor.specialisationName
        );
      }
    });

    return Array.from(unique.entries()).map(([id, name]) => ({
      id,
      name,
    }));
  }, [doctors]);

  /* Create doctor lookup. */
  const doctorById = useMemo(
    () => new Map(doctors.map((doctor) => [doctor.id, doctor])),
    [doctors]
  );

  /* Join active sessions with doctors. */
  const activeSessions = useMemo(
    () =>
      sessions
        .filter((session) =>
          ACTIVE_SESSION_STATUSES.includes(session.status)
        )
        .map((session) => ({
          ...session,
          doctor: doctorById.get(session.doctorId),
        }))
        .filter((session) => session.doctor),
    [sessions, doctorById]
  );

  /* Apply filters except the selected date. */
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return activeSessions.filter((session) => {
      const { doctor } = session;

      if (
        sessionType &&
        session.sessionType !== sessionType
      ) {
        return false;
      }

      if (
        doctorFilter &&
        String(doctor.id) !== doctorFilter
      ) {
        return false;
      }

      if (
        specialisation &&
        String(doctor.specialisationId) !== specialisation
      ) {
        return false;
      }

      if (query) {
        const searchable =
          `${doctor.fullName || ""} ${
            doctor.specialisationName || ""
          }`.toLowerCase();

        if (!searchable.includes(query)) return false;
      }

      return true;
    });
  }, [
    activeSessions,
    sessionType,
    doctorFilter,
    specialisation,
    search,
  ]);

  /* Calculate session counts for each day. */
  const dayCounts = useMemo(() => {
    const counts = new Map();

    filtered.forEach((session) => {
      if (!session.sessionDate) return;

      counts.set(
        session.sessionDate,
        (counts.get(session.sessionDate) || 0) + 1
      );
    });

    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, count]) => ({ day, count }));
  }, [filtered]);

  /* Apply date filter and sort by session start time. */
  const available = useMemo(
    () =>
      filtered
        .filter(
          (session) =>
            !date || session.sessionDate === date
        )
        .sort((a, b) => {
          const timeA = String(
            a.startTime ?? a.startAt ?? ""
          );

          const timeB = String(
            b.startTime ?? b.startAt ?? ""
          );

          return timeA.localeCompare(timeB);
        }),
    [filtered, date]
  );

  /* Group sessions by date. */
  const dayGroups = useMemo(() => {
    const groups = new Map();

    available.forEach((session) => {
      const key = session.sessionDate || "Unscheduled";

      if (!groups.has(key)) {
        groups.set(key, []);
      }

      groups.get(key).push(session);
    });

    return Array.from(groups.entries()).map(([day, items]) => ({
      day,
      sessions: items,
    }));
  }, [available]);

  const hasFilters = Boolean(
    search ||
      specialisation ||
      date ||
      sessionType ||
      doctorFilter
  );

  const onlineCount = available.filter(
    (session) => session.sessionType === "ONLINE"
  ).length;

  const physicalCount = available.length - onlineCount;

  /* Clear all filters. */
  function clearFilters() {
    setSearch("");
    setSpecialisation("");
    setDate("");
    setSessionType("");
    setDoctorFilter("");
  }

  /* Navigate to session booking. */
  function selectSession(sessionId) {
    router.push(
      `/patient/appointments/session_mode?sessionId=${sessionId}`
    );
  }

  return (
    <main className="booking-page">
      {/* Page header */}
      <header className="booking-header">
        <div>
          <h1 className="booking-title">
            Book an appointment
          </h1>

          <p className="booking-intro">
            Pick a day, then choose a session with open slots.
          </p>
        </div>

        <button
          type="button"
          className="text-link-button"
          onClick={() => router.push("/patient/dashboard")}
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </button>
      </header>

      {/* Date selection */}
      {!loading && dayCounts.length > 0 && (
        <nav className="day-strip" aria-label="Choose a day">
          <button
            type="button"
            className="day-chip day-chip-all"
            aria-pressed={!date}
            onClick={() => setDate("")}
          >
            <span className="chip-day-text">All days</span>
            <span className="chip-count">
              {plural(filtered.length, "session")}
            </span>
          </button>

          {dayCounts.slice(0, 14).map(({ day, count }) => {
            const parts = getChipParts(day);
            const pressed = date === day;

            return (
              <button
                key={day}
                type="button"
                className="day-chip"
                aria-pressed={pressed}
                onClick={() =>
                  setDate(pressed ? "" : day)
                }
              >
                <span className="chip-weekday">
                  {parts.weekday}, {parts.month}
                </span>

                <span className="chip-day">
                  {parts.day}
                </span>

                <span className="chip-count">
                  {plural(count, "session")}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      <div className="booking-body">
        {/* Filters */}
        <aside className="filter-rail" aria-label="Filters">
          <div className="filter-rail-head">
            <h2>
              <SlidersHorizontal size={16} />
              Filters
            </h2>

            {hasFilters && (
              <button
                type="button"
                className="text-link-button text-link-small"
                onClick={clearFilters}
              >
                <RefreshCw size={14} />
                Clear
              </button>
            )}
          </div>

          <div className="field">
            <label htmlFor="doctor-search">
              Doctor or specialisation
            </label>

            <div className="search-field">
              <Search size={16} />

              <input
                id="doctor-search"
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search by name"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="specialisation">
              Specialisation
            </label>

            <select
              id="specialisation"
              value={specialisation}
              onChange={(event) =>
                setSpecialisation(event.target.value)
              }
            >
              <option value="">All specialisations</option>

              {specialisations.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="session-date">
              Specific date
            </label>

            <input
              id="session-date"
              type="date"
              value={date}
              onChange={(event) =>
                setDate(event.target.value)
              }
            />
          </div>

          <div className="field">
            <label htmlFor="session-type">
              Session type
            </label>

            <select
              id="session-type"
              value={sessionType}
              onChange={(event) =>
                setSessionType(event.target.value)
              }
            >
              <option value="">All session types</option>
              <option value="PHYSICAL">In person</option>
              <option value="ONLINE">Online</option>
            </select>
          </div>

          {doctorFilter && (
            <div className="doctor-notice">
              <Stethoscope size={16} />

              <p>Showing sessions for one doctor.</p>

              <button
                type="button"
                className="text-link-button text-link-small"
                onClick={() => setDoctorFilter("")}
              >
                Show all doctors
              </button>
            </div>
          )}
        </aside>

        {/* Results */}
        <section className="results" aria-live="polite">
          {error && (
            <div className="booking-alert" role="alert">
              <AlertCircle size={18} />
              <p>{error}</p>
            </div>
          )}

          <div className="results-head">
            <h2>Available sessions</h2>

            {!loading && (
              <p className="results-summary">
                {plural(available.length, "session")}
                {" · "}
                {onlineCount} online, {physicalCount} in person
              </p>
            )}
          </div>

          {loading ? (
            <div
              className="skeleton-list"
              aria-label="Loading sessions"
            >
              <div className="skeleton-row" />
              <div className="skeleton-row" />
              <div className="skeleton-row" />
            </div>
          ) : available.length === 0 ? (
            <div className="empty-state">
              <CalendarDays size={26} />

              <h3>No sessions match these filters</h3>

              <p>
                Try another day, or clear the filters to see every
                session.
              </p>

              {hasFilters && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={clearFilters}
                >
                  <RefreshCw size={15} />
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            dayGroups.map((group) => (
              <div className="day-group" key={group.day}>
                <h3 className="day-group-title">
                  {formatGroupDate(group.day)}

                  <span>
                    {plural(group.sessions.length, "session")}
                  </span>
                </h3>

                {/* Table header */}
                <div className="slot-header" aria-hidden="true">
                  <span>Time</span>
                  <span>Doctor</span>
                  <span>Type</span>
                  <span>Availability</span>
                  <span>Consultation fee</span>
                  <span>Action</span>
                </div>

                {/* Session rows */}
                <ul className="slot-list">
                  {group.sessions.map((session) => (
                    <SessionRow
                      key={session.id}
                      session={session}
                      timeZone={timeZone}
                      onSelect={selectSession}
                    />
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
