
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Hospital,
  Search,
  Video,
  X,
} from "lucide-react";

import { apiFetch, userApiError } from "../../../../../../lib/api";
import { readableStatus } from "../../../../../../lib/patient";

import "./book_appointment.css";

const ACTIVE_SESSION_STATUSES = ["SCHEDULED", "OPEN", "IN_PROGRESS"];
const LOW_SLOT_THRESHOLD = 3;
const CAPACITY_TICKS = 10;
const DEFAULT_TIME_ZONE = "Asia/Colombo";
const LOCALE = "en-LK";
const MAX_DAY_CHIPS = 14;

/* ---------- Date and time helpers ---------- */

/* Get the current date and time in Sri Lankan time. */
function getCurrentDateTime(timeZone = DEFAULT_TIME_ZONE) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const values = {};

  parts.forEach((part) => {
    if (part.type !== "literal") {
      values[part.type] = part.value;
    }
  });

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    minutes: Number(values.hour) * 60 + Number(values.minute),
  };
}

/* Convert a session time into minutes after midnight. */
function getTimeInMinutes(value) {
  if (!value) return null;

  const match = String(value)
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);

  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  return hours * 60 + minutes;
}

/* Check whether a session is still in the future. */
function isUpcomingSession(session, currentDateTime) {
  if (!session.sessionDate) return false;

  const sessionDate = String(session.sessionDate).slice(0, 10);

  // Hide sessions without a valid date.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sessionDate)) {
    return false;
  }

  // Hide all previous dates.
  if (sessionDate < currentDateTime.date) {
    return false;
  }

  // Keep all sessions scheduled for future dates.
  if (sessionDate > currentDateTime.date) {
    return true;
  }

  // For today's sessions, only show sessions that have not started.
  const startTime = getTimeInMinutes(
    session.startTime ?? session.startAt
  );

  if (startTime === null) {
    return false;
  }

  return startTime > currentDateTime.minutes;
}

/* ---------- Capacity helpers ---------- */

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function getRemainingSlots(session) {
  const capacity = Number(session.maxPatients);

  if (!Number.isFinite(capacity) || capacity <= 0) {
    return null;
  }

  const bookedCount =
    session.bookedCount ??
    session.appointmentCount ??
    session.totalBooked ??
    session.currentBookings;

  if (bookedCount !== undefined && bookedCount !== null) {
    const booked = Number(bookedCount);

    if (!Number.isFinite(booked)) {
      return null;
    }

    return Math.max(0, capacity - booked);
  }

  if (session.nextAppointmentNumber != null) {
    const nextNumber = Number(session.nextAppointmentNumber);

    if (!Number.isFinite(nextNumber)) {
      return null;
    }

    return Math.max(0, capacity - (nextNumber - 1));
  }

  return null;
}

function getCapacityInfo(session) {
  const capacity = Number(session.maxPatients);
  const remaining = getRemainingSlots(session);

  if (remaining === null) {
    return {
      level: "unknown",
      filledTicks: 0,
      text: "Availability not confirmed",
    };
  }

  if (remaining === 0) {
    return {
      level: "full",
      filledTicks: CAPACITY_TICKS,
      text: "Fully booked",
    };
  }

  const filledTicks = Math.round(
    ((capacity - remaining) / capacity) * CAPACITY_TICKS
  );

  if (remaining <= LOW_SLOT_THRESHOLD) {
    return {
      level: "low",
      filledTicks,
      text: `Only ${remaining} ${
        remaining === 1 ? "place" : "places"
      } left`,
    };
  }

  return {
    level: "ok",
    filledTicks,
    text: `${remaining} places open`,
  };
}

/* ---------- Display helpers ---------- */

function formatFee(session, doctor) {
  const fee = session.consultationFee ?? doctor?.consultationFee ?? 0;

  return Number(fee).toLocaleString(LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function formatTimeValue(value, timeZone) {
  if (!value) return "";

  const timeString = String(value).trim();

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

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return "";
  }

  return parsedDate.toLocaleTimeString(LOCALE, {
    timeZone: timeZone || DEFAULT_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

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
  if (!value || value === "Unscheduled") {
    return "Date not set";
  }

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function getChipParts(value) {
  const date = new Date(`${value}T00:00:00`);

  return {
    weekday: date.toLocaleDateString(LOCALE, {
      weekday: "short",
    }),
    month: date.toLocaleDateString(LOCALE, {
      month: "short",
    }),
    day: date.toLocaleDateString(LOCALE, {
      day: "numeric",
    }),
  };
}

function getInitials(name) {
  const initials = String(name || "")
    .replace(/^dr\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

  return initials || "Dr";
}

/* ---------- Session row ---------- */

function CapacityTicks({ filledTicks, label }) {
  return (
    <div className="bk-ticks" role="img" aria-label={label}>
      {Array.from({ length: CAPACITY_TICKS }, (_, index) => (
        <span
          key={index}
          className="bk-tick"
          data-on={index < filledTicks ? "true" : "false"}
        />
      ))}
    </div>
  );
}

function SessionRow({ session, timeZone, onSelect }) {
  const info = getCapacityInfo(session);
  const isOnline = session.sessionType === "ONLINE";
  const doctorName = session.doctor.fullName || "Doctor";

  return (
    <li className="bk-row">
      <p className="bk-time">
        {formatSessionTime(session, timeZone)}
      </p>

      <div className="bk-doctor">
        <span className="bk-avatar" aria-hidden="true">
          {getInitials(doctorName)}
        </span>

        <div>
          <h4 className="bk-doctor-name">
            {doctorName}
          </h4>

          <p className="bk-doctor-spec">
            {session.doctor.specialisationName || "Medical specialist"}
          </p>

          <div className="bk-facts">
            <span className="bk-fact">
              {isOnline ? (
                <Video size={14} aria-hidden="true" />
              ) : (
                <Hospital size={14} aria-hidden="true" />
              )}

              {readableStatus(session.sessionType)}
            </span>

            <span className="bk-fact bk-fact-fee">
              LKR {formatFee(session, session.doctor)}
            </span>
          </div>
        </div>
      </div>

      <div className="bk-avail" data-level={info.level}>
        {info.level !== "unknown" && (
          <CapacityTicks
            filledTicks={info.filledTicks}
            label={info.text}
          />
        )}

        <span className="bk-avail-text">
          {info.text}
        </span>
      </div>

      <button
        type="button"
        className="bk-btn"
        onClick={() => onSelect(session.id)}
      >
        Book session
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

  const [timeZone, setTimeZone] = useState(DEFAULT_TIME_ZONE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* Current hospital date and time.
     Recalculated when the component renders. */
  const currentDateTime = useMemo(
    () => getCurrentDateTime(DEFAULT_TIME_ZONE),
    []
  );

  /* Load doctors, sessions and patient details. */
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

        setDoctors(
          Array.isArray(doctorData) ? doctorData : []
        );

        setSessions(
          Array.isArray(sessionData) ? sessionData : []
        );

        setTimeZone(
          patient?.timeZone || DEFAULT_TIME_ZONE
        );

        const params = new URLSearchParams(window.location.search);

        setDoctorFilter(
          params.get("doctorId") || ""
        );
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
        if (active) {
          setLoading(false);
        }
      }
    }

    loadBookingData();

    return () => {
      active = false;
    };
  }, []);

  /* Unique specialisations. */
  const specialisations = useMemo(() => {
    const unique = new Map();

    doctors.forEach((doctor) => {
      if (
        doctor.specialisationId &&
        doctor.specialisationName
      ) {
        unique.set(
          doctor.specialisationId,
          doctor.specialisationName
        );
      }
    });

    return Array.from(unique.entries()).map(
      ([id, name]) => ({ id, name })
    );
  }, [doctors]);

  /* Doctor lookup by ID. */
  const doctorById = useMemo(
    () =>
      new Map(
        doctors.map((doctor) => [
          String(doctor.id),
          doctor,
        ])
      ),
    [doctors]
  );

  /* Upcoming sessions only.
     Hide previous dates and sessions that have already started.
     Also hide fully booked sessions. */
  const activeSessions = useMemo(
    () =>
      sessions
        .filter((session) =>
          ACTIVE_SESSION_STATUSES.includes(session.status)
        )
        .filter((session) =>
          isUpcomingSession(session, currentDateTime)
        )
        .map((session) => ({
          ...session,
          doctor: doctorById.get(String(session.doctorId)),
        }))
        .filter((session) => session.doctor)
        .filter((session) => {
          const remaining = getRemainingSlots(session);

          // Keep unknown availability visible.
          // Hide sessions with no remaining places.
          return remaining === null || remaining > 0;
        }),
    [sessions, doctorById, currentDateTime]
  );

  /* Search and other filters. */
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
        const searchable = `${doctor.fullName || ""} ${
          doctor.specialisationName || ""
        }`.toLowerCase();

        if (!searchable.includes(query)) {
          return false;
        }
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

  /* Day counts for upcoming sessions only. */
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
      .map(([day, count]) => ({
        day,
        count,
      }));
  }, [filtered]);

  /* Apply date filter and sort by start time. */
  const available = useMemo(
    () =>
      filtered
        .filter(
          (session) =>
            !date || session.sessionDate === date
        )
        .sort((a, b) =>
          String(a.startTime ?? a.startAt ?? "").localeCompare(
            String(b.startTime ?? b.startAt ?? "")
          )
        ),
    [filtered, date]
  );

  /* Group sessions by date. */
  const dayGroups = useMemo(() => {
    const groups = new Map();

    available.forEach((session) => {
      const day = session.sessionDate;

      if (!groups.has(day)) {
        groups.set(day, []);
      }

      groups.get(day).push(session);
    });

    return Array.from(groups.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, sessions]) => ({
        day,
        sessions,
      }));
  }, [available]);

  const focusedDoctorName = doctorFilter
    ? doctors.find(
        (doctor) => String(doctor.id) === doctorFilter
      )?.fullName
    : "";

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

  function clearFilters() {
    setSearch("");
    setSpecialisation("");
    setDate("");
    setSessionType("");
    setDoctorFilter("");
  }

  function selectSession(sessionId) {
    router.push(
      `/patient/appointments/session_mode?sessionId=${sessionId}`
    );
  }

  /* ---------- Render ---------- */

  return (
    <main className="bk">
      <div className="bk-wrap">
        <header className="bk-head">
          <div>
            <h1 className="bk-title">
              Book an appointment
            </h1>

            <p className="bk-lede">
              Choose a day, then pick a session with open places.
            </p>
          </div>

          <button
            type="button"
            className="bk-back"
            onClick={() => router.push("/patient/dashboard")}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to dashboard
          </button>
        </header>

        {!loading && dayCounts.length > 0 && (
          <nav className="bk-days" aria-label="Choose a day">
            <button
              type="button"
              className="bk-day"
              aria-pressed={!date}
              onClick={() => setDate("")}
            >
              <span className="bk-day-all-label">
                All days
              </span>

              <span className="bk-day-count">
                {plural(filtered.length, "session")}
              </span>
            </button>

            {dayCounts
              .slice(0, MAX_DAY_CHIPS)
              .map(({ day, count }) => {
                const parts = getChipParts(day);
                const pressed = date === day;

                return (
                  <button
                    key={day}
                    type="button"
                    className="bk-day"
                    aria-pressed={pressed}
                    onClick={() =>
                      setDate(pressed ? "" : day)
                    }
                  >
                    <span className="bk-day-dow">
                      {parts.weekday}, {parts.month}
                    </span>

                    <span className="bk-day-num">
                      {parts.day}
                    </span>

                    <span className="bk-day-count">
                      {plural(count, "session")}
                    </span>
                  </button>
                );
              })}
          </nav>
        )}

        <section
          className="bk-toolbar"
          aria-label="Filter sessions"
        >
          <div className="bk-field bk-field--search">
            <label htmlFor="bk-search">
              Doctor or specialisation
            </label>

            <div className="bk-search">
              <Search size={16} aria-hidden="true" />

              <input
                id="bk-search"
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Doctor name or specialisation"
              />
            </div>
          </div>

          <div className="bk-field">
            <label htmlFor="bk-specialisation">
              Specialisation
            </label>

            <select
              id="bk-specialisation"
              value={specialisation}
              onChange={(event) =>
                setSpecialisation(event.target.value)
              }
            >
              <option value="">
                All specialisations
              </option>

              {specialisations.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div className="bk-field">
            <label htmlFor="bk-date">
              Specific date
            </label>

            <input
              id="bk-date"
              type="date"
              min={currentDateTime.date}
              value={date}
              onChange={(event) =>
                setDate(event.target.value)
              }
            />
          </div>

          <div className="bk-field">
            <label htmlFor="bk-type">
              Session type
            </label>

            <select
              id="bk-type"
              value={sessionType}
              onChange={(event) =>
                setSessionType(event.target.value)
              }
            >
              <option value="">
                All session types
              </option>

              <option value="PHYSICAL">
                In person
              </option>

              <option value="ONLINE">
                Online
              </option>
            </select>
          </div>
        </section>

        <div className="bk-meta">
          <div className="bk-meta-left">
            {focusedDoctorName && (
              <span className="bk-chip">
                {focusedDoctorName}

                <button
                  type="button"
                  onClick={() => setDoctorFilter("")}
                  aria-label={`Remove filter for ${focusedDoctorName}`}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </span>
            )}

            {!loading && (
              <p className="bk-summary">
                <strong>
                  {plural(available.length, "session")}
                </strong>

                {`, ${onlineCount} online and ${physicalCount} in person`}
              </p>
            )}
          </div>

          {hasFilters && (
            <button
              type="button"
              className="bk-clear"
              onClick={clearFilters}
            >
              Clear all filters
            </button>
          )}
        </div>

        {error && (
          <div className="bk-alert" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <p>{error}</p>
          </div>
        )}

        {loading ? (
          <div
            className="bk-skeleton"
            role="status"
            aria-label="Loading sessions"
          >
            <div className="bk-skel-row" />
            <div className="bk-skel-row" />
            <div className="bk-skel-row" />
          </div>
        ) : available.length === 0 ? (
          <div className="bk-empty">
            <div className="bk-empty-icon">
              <CalendarDays size={26} aria-hidden="true" />
            </div>

            <h3>No upcoming sessions available</h3>

            <p>
              There are no upcoming sessions matching your filters.
              Please try another specialisation or session type.
            </p>

            {hasFilters && (
              <button
                type="button"
                className="bk-btn"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          dayGroups.map((group) => (
            <section
              className="bk-group"
              key={group.day}
              aria-labelledby={`day-${group.day}`}
            >
              <div className="bk-group-head">
                <h3
                  className="bk-group-title"
                  id={`day-${group.day}`}
                >
                  {formatGroupDate(group.day)}
                </h3>

                <span className="bk-group-count">
                  {plural(group.sessions.length, "session")}
                </span>
              </div>

              <ul className="bk-list">
                {group.sessions.map((session) => (
                  <SessionRow
                    key={session.id}
                    session={session}
                    timeZone={timeZone}
                    onSelect={selectSession}
                  />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </main>
  );
}
