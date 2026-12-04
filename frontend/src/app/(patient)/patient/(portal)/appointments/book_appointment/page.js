"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, userApiError } from "../../../../../../lib/api";
import { formatSessionRange, readableStatus } from "../../../../../../lib/patient";

const ACTIVE_SESSION_STATUSES = ["SCHEDULED", "OPEN", "IN_PROGRESS"];

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2";

const CONTROL =
  "w-full rounded-xl border border-brand-200 bg-surface px-3 py-2.5 text-sm text-brand-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-400/40";

function getRemainingSlots(session) {
  const capacity = Number(session.maxPatients);

  if (!Number.isFinite(capacity) || capacity <= 0) {
    return null;
  }

  // Prefer an explicit booking count if the API provides one.
  const bookedCount =
    session.bookedCount ??
    session.appointmentCount ??
    session.totalBooked ??
    session.currentBookings;

  if (bookedCount !== undefined && bookedCount !== null) {
    return Math.max(0, capacity - Number(bookedCount));
  }

  // Otherwise use the next appointment number if available.
  if (session.nextAppointmentNumber != null) {
    return Math.max(0, capacity - (Number(session.nextAppointmentNumber) - 1));
  }

  // Without booking information, capacity cannot be calculated reliably.
  return null;
}

function formatFee(session, doctor) {
  const fee = session.consultationFee ?? doctor?.consultationFee ?? 0;

  return Number(fee).toLocaleString("en-LK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

/** Loads the public doctor catalogue and session schedule used by booking. */
export default function BookAppointmentPage() {
  const router = useRouter();

  const [doctors, setDoctors] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [search, setSearch] = useState("");
  const [specialisation, setSpecialisation] = useState("");
  const [date, setDate] = useState("");
  const [sessionType, setSessionType] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("");
  const [timeZone, setTimeZone] = useState("UTC");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
        setTimeZone(patient?.timeZone || "UTC");

        const params = new URLSearchParams(window.location.search);
        setDoctorFilter(params.get("doctorId") || "");
      } catch (requestError) {
        if (active) {
          setError(
            userApiError(requestError, "Unable to load doctors and sessions. Please try again.")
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

  const specialisations = useMemo(() => {
    const unique = new Map();

    doctors.forEach((doctor) => {
      if (doctor.specialisationId && doctor.specialisationName) {
        unique.set(doctor.specialisationId, doctor.specialisationName);
      }
    });

    return Array.from(unique.entries()).map(([id, name]) => ({ id, name }));
  }, [doctors]);

  const doctorById = useMemo(
    () => new Map(doctors.map((doctor) => [doctor.id, doctor])),
    [doctors]
  );

  const available = useMemo(() => {
    return sessions
      .filter((session) => ACTIVE_SESSION_STATUSES.includes(session.status))
      .filter((session) => !date || session.sessionDate === date)
      .filter((session) => !sessionType || session.sessionType === sessionType)
      .map((session) => ({
        ...session,
        doctor: doctorById.get(session.doctorId),
      }))
      .filter((session) => session.doctor)
      .filter(({ doctor }) => !doctorFilter || String(doctor.id) === doctorFilter)
      .filter(
        ({ doctor }) =>
          !specialisation || String(doctor.specialisationId) === specialisation
      )
      .filter(
        ({ doctor }) =>
          !search ||
          `${doctor.fullName || ""} ${doctor.specialisationName || ""}`
            .toLowerCase()
            .includes(search.trim().toLowerCase())
      )
      .sort((a, b) =>
        String(a.startAt || a.sessionDate || "").localeCompare(
          String(b.startAt || b.sessionDate || "")
        )
      );
  }, [sessions, doctorById, date, sessionType, specialisation, search, doctorFilter]);

  const hasFilters = Boolean(search || specialisation || date || sessionType || doctorFilter);

  function clearFilters() {
    setSearch("");
    setSpecialisation("");
    setDate("");
    setSessionType("");
    // Also clear the doctor from the URL, so "Clear filters" really shows everything.
    setDoctorFilter("");
  }

  return (
    <section className="mx-auto max-w-6xl">
      {/* Page header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">
            Patient booking
          </p>

          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-900">
            Find a doctor and session
          </h1>

          <p className="mt-1 text-slate-600">
            Choose an available hospital or online session from the live schedule.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/patient/dashboard")}
          className={`rounded-xl bg-brand-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800 ${FOCUS}`}
        >
          Back to dashboard
        </button>
      </header>

      {/* Filters */}
      <section className="mb-6 rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-brand-900">Filter sessions</h2>
          <p className="text-sm text-slate-600">
            Search doctors and find sessions that match your preferences.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search doctor…"
            aria-label="Search doctor"
            className={`${CONTROL} placeholder:text-slate-400`}
          />

          <select
            value={specialisation}
            onChange={(event) => setSpecialisation(event.target.value)}
            aria-label="Filter by specialisation"
            className={CONTROL}
          >
            <option value="">All specialisations</option>
            {specialisations.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            aria-label="Filter by date"
            className={CONTROL}
          />

          <select
            value={sessionType}
            onChange={(event) => setSessionType(event.target.value)}
            aria-label="Filter by session type"
            className={CONTROL}
          >
            <option value="">All session types</option>
            <option value="PHYSICAL">Physical</option>
            <option value="ONLINE">Online</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4">
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className={`rounded text-sm font-semibold text-brand-600 hover:text-brand-800 hover:underline ${FOCUS}`}
            >
              Clear filters
            </button>
          )}

          {doctorFilter && (
            <button
              type="button"
              onClick={() => setDoctorFilter("")}
              className={`rounded text-sm font-semibold text-brand-600 hover:text-brand-800 hover:underline ${FOCUS}`}
            >
              Showing one doctor. Show all doctors
            </button>
          )}
        </div>
      </section>

      {/* Errors */}
      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Sessions */}
      {loading ? (
        <div role="status" className="rounded-2xl border border-brand-100 bg-surface p-8 text-slate-600">
          Loading live sessions…
        </div>
      ) : available.length === 0 ? (
        <div className="rounded-2xl border border-brand-100 bg-surface p-8 text-center">
          <h3 className="text-lg font-bold text-brand-900">No sessions found</h3>
          <p className="mt-2 text-slate-600">No available sessions match your filters.</p>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className={`mt-4 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 ${FOCUS}`}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {available.map((session) => {
            const remaining = getRemainingSlots(session);
            const full = remaining !== null && remaining === 0;

            return (
              <article
                key={session.id}
                className="rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm transition hover:shadow-md"
              >
                {/* Doctor */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-brand-600">
                      {session.doctor.specialisationName}
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-brand-900">
                      {session.doctor.fullName}
                    </h2>
                  </div>

                  <span className="shrink-0 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                    {readableStatus(session.sessionType)}
                  </span>
                </div>

                {/* Session details */}
                <div className="mt-4 space-y-2">
                  <p className="text-slate-700">{formatSessionRange(session, timeZone)}</p>

                  <p className="text-sm text-slate-600">
                    {remaining === null
                      ? "Slot availability not confirmed"
                      : `${remaining} appointment slot${remaining === 1 ? "" : "s"} remaining`}
                  </p>

                  <p className="text-sm font-semibold text-brand-900">
                    Consultation fee: LKR {formatFee(session, session.doctor)}
                  </p>
                </div>

                {/* Status */}
                <div className="mt-4">
                  {full ? (
                    <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                      This session is fully booked.
                    </p>
                  ) : (
                    <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">
                      {remaining === null
                        ? "Session is listed as available. Capacity has not been confirmed."
                        : "Appointments are available for this session."}
                    </p>
                  )}
                </div>

                {/* Booking */}
                <button
                  type="button"
                  disabled={full}
                  onClick={() =>
                    router.push(`/patient/appointments/session_mode?sessionId=${session.id}`)
                  }
                  className={`mt-5 w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 ${FOCUS}`}
                >
                  {full ? "Session fully booked" : "Select session"}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}