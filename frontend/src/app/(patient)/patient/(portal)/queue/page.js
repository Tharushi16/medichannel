"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

import { apiFetch, userApiError } from "../../../../../lib/api";
import { connectRealtime } from "../../../../../lib/realtime";
import {
  formatPatientDate,
  formatSessionRange,
  readableStatus,
} from "../../../../../lib/patient";

const ACTIVE_STATUSES = [
  "BOOKED",
  "ARRIVED",
  "IN_CONSULTATION",
];

function sameId(a, b) {
  return String(a) === String(b);
}

/** Reads the patient's queue from the API and subscribes to server queue updates. */
function QueueContent() {
  const params = useSearchParams();
  const requestedAppointmentId = params.get("appointmentId");

  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [queue, setQueue] = useState([]);

  const [selectedId, setSelectedId] = useState("");
  const [timeZone, setTimeZone] = useState("UTC");

  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [queueLoading, setQueueLoading] = useState(false);

  const [error, setError] = useState("");

  const connectionRef = useRef(null);
  const unsubscribeRef = useRef(null);
  const requestRef = useRef(0);

  // Active appointments
  const activeAppointments = useMemo(() => {
    return appointments.filter((item) =>
      ACTIVE_STATUSES.includes(item.appointmentStatus)
    );
  }, [appointments]);

  // Selected appointment
  const selected = useMemo(() => {
    return (
      activeAppointments.find(
        (item) => sameId(item.id, selectedId)
      ) || null
    );
  }, [activeAppointments, selectedId]);

  // Load all patient data
  const load = useCallback(async () => {
    const requestId = ++requestRef.current;

    setLoading(true);
    setError("");

    try {
      const [
        patient,
        appointmentData,
        sessionData,
        doctorData,
      ] = await Promise.all([
        apiFetch("/patients/me"),
        apiFetch("/appointments/mine"),
        apiFetch("/sessions"),
        apiFetch("/doctors/public"),
      ]);

      if (requestId !== requestRef.current) return;

      const allAppointments = appointmentData || [];
      const usable = allAppointments.filter((item) =>
        ACTIVE_STATUSES.includes(item.appointmentStatus)
      );

      const chosen =
        usable.find(
          (item) =>
            sameId(item.id, requestedAppointmentId)
        ) ||
        usable.find((item) => sameId(item.id, selectedId)) ||
        usable[0] ||
        null;

      setTimeZone(patient?.timeZone || "UTC");
      setAppointments(allAppointments);
      setSessions(sessionData || []);
      setDoctors(doctorData || []);
      setSelectedId(chosen ? String(chosen.id) : "");

      if (chosen) {
        setQueueLoading(true);

        const queueData = await apiFetch(
          `/queue/sessions/${chosen.sessionId}`
        );

        if (requestId !== requestRef.current) return;

        setQueue(queueData || []);
      } else {
        setQueue([]);
      }
    } catch (requestError) {
      if (requestId === requestRef.current) {
        setError(userApiError(requestError));
      }
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
        setQueueLoading(false);
      }
    }
  }, [requestedAppointmentId, selectedId]);

  // Initial load and refresh
  useEffect(() => {
    load();
  }, [load]);

  // Load queue when appointment changes
  const loadSelectedQueue = useCallback(async (appointment) => {
    const requestId = ++requestRef.current;

    if (!appointment) {
      setQueue([]);
      return;
    }

    setQueueLoading(true);
    setError("");

    try {
      const data = await apiFetch(
        `/queue/sessions/${appointment.sessionId}`
      );

      if (requestId !== requestRef.current) return;

      setQueue(data || []);
    } catch (requestError) {
      if (requestId === requestRef.current) {
        setError(userApiError(requestError));
      }
    } finally {
      if (requestId === requestRef.current) {
        setQueueLoading(false);
      }
    }
  }, []);

  // Resolve session and doctor
  const session = useMemo(() => {
    if (!selected) return null;

    return (
      sessions.find(
        (item) =>
          sameId(item.id, selected.sessionId)
      ) || null
    );
  }, [selected, sessions]);

  const doctor = useMemo(() => {
    if (!session) return null;

    return (
      doctors.find(
        (item) => sameId(item.id, session.doctorId)
      ) || null
    );
  }, [session, doctors]);

  // Subscribe to live queue updates
  useEffect(() => {
    if (!selected?.sessionId) {
      setConnected(false);
      return undefined;
    }

    let active = true;
    let client = null;
    let unsubscribe = () => {};

    setConnected(false);

    async function connect() {
      try {
        client = await connectRealtime({
          onStatus: (status) => {
            if (active) {
              setConnected(status === "connected");
            }
          },
        });

        if (!active) {
          client.close();
          return;
        }

        connectionRef.current = client;

        unsubscribe = client.subscribe(
          `/topic/queue/${selected.sessionId}`,
          (update) => {
            if (!active || !update) return;

            // Update appointment information
            setAppointments((current) =>
              current.map((item) =>
                sameId(item.id, update.appointmentId)
                  ? {
                      ...item,
                      appointmentStatus:
                        update.appointmentStatus ??
                        item.appointmentStatus,
                      estimatedAt:
                        update.estimatedAt ??
                        item.estimatedAt,
                    }
                  : item
              )
            );

            // Update selected appointment
            setSelectedId((currentId) => {
              if (
                !sameId(
                  currentId,
                  update.appointmentId
                )
              ) {
                return currentId;
              }

              if (
                update.appointmentStatus === "CANCELLED" ||
                update.appointmentStatus === "NO_SHOW"
              ) {
                return currentId;
              }

              return currentId;
            });

            // Update queue rows
            setQueue((current) => {
              if (
                update.appointmentStatus === "CANCELLED" ||
                update.appointmentStatus === "NO_SHOW"
              ) {
                return current.filter(
                  (item) =>
                    !sameId(
                      item.appointmentId,
                      update.appointmentId
                    )
                );
              }

              const exists = current.some(
                (item) =>
                  sameId(
                    item.appointmentId,
                    update.appointmentId
                  )
              );

              if (!exists) {
                return current;
              }

              return current.map((item) =>
                sameId(
                  item.appointmentId,
                  update.appointmentId
                )
                  ? { ...item, ...update }
                  : item
              );
            });
          }
        );

        unsubscribeRef.current = unsubscribe;
      } catch {
        if (active) {
          setConnected(false);
        }
      }
    }

    connect();

    return () => {
      active = false;
      setConnected(false);

      unsubscribe();

      unsubscribeRef.current = null;

      client?.close();

      if (connectionRef.current === client) {
        connectionRef.current = null;
      }
    };
  }, [selected?.sessionId]);

  // Find selected patient's queue record
  const record = useMemo(() => {
    if (!selected) return null;

    return (
      queue.find(
        (item) =>
          sameId(
            item.appointmentId,
            selected.id
          )
      ) || null
    );
  }, [queue, selected]);

  // Current serving number
  const currentNumber =
    record?.nowServingNumber ??
    session?.nowServingNumber ??
    0;

  // Appointment number
  const appointmentNumber =
    record?.appointmentNumber ??
    selected?.appointmentNumber ??
    0;

  // Patients ahead (approximation based on queue numbers)
  const patientsAhead = Math.max(
    0,
    Number(appointmentNumber) -
      Number(currentNumber)
  );

  // Estimated time
  const estimated =
    record?.estimatedAt ||
    selected?.estimatedAt ||
    null;

  const isBeingCalled =
    Number(appointmentNumber) > 0 &&
    Number(currentNumber) >=
      Number(appointmentNumber);

  // Change selected appointment
  async function handleAppointmentChange(value) {
    setSelectedId(value);
    setQueue([]);
    setError("");

    const next = activeAppointments.find(
      (item) => sameId(item.id, value)
    );

    if (!next) return;

    await loadSelectedQueue(next);
  }

  return (
    <section className="mx-auto max-w-5xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
            Live queue
          </p>

          <h1 className="mt-2 text-3xl font-semibold text-slate-900">
            Track your appointment
          </h1>

          <p className="mt-2 text-slate-500">
            Track your queue position and estimated consultation time.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-700" />

          <p className="mt-4 text-center text-slate-500">
            Loading queue information...
          </p>
        </div>
      ) : (
        <>
          {/* Appointment selector */}
          {activeAppointments.length > 1 && (
            <div className="mb-5">
              <label
                htmlFor="appointment-select"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Select appointment
              </label>

              <select
                id="appointment-select"
                value={selectedId}
                onChange={(event) =>
                  handleAppointmentChange(
                    event.target.value
                  )
                }
                className="w-full rounded-xl border border-slate-200 bg-white p-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              >
                {activeAppointments.map((item) => (
                  <option
                    key={item.id}
                    value={String(item.id)}
                  >
                    Appointment #{item.appointmentNumber} ·{" "}
                    {readableStatus(
                      item.appointmentStatus
                    )}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Empty state */}
          {!selected ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">
                No active queue
              </h2>

              <p className="mt-2 text-slate-500">
                You currently have no active appointment
                to track.
              </p>

              <Link
                href="/patient/appointments/book_appointment"
                className="mt-5 inline-flex rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white transition hover:bg-teal-800"
              >
                Book an appointment
              </Link>
            </div>
          ) : (
            /* Queue Card */
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              {/* Doctor */}
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-teal-700">
                    {doctor?.specialisationName ||
                      "Consultation"}
                  </p>

                  <h2 className="mt-1 text-2xl font-semibold text-slate-900">
                    {doctor?.fullName || "Doctor"}
                  </h2>

                  <p className="mt-2 text-slate-500">
                    {session
                      ? formatSessionRange(
                          session,
                          timeZone
                        )
                      : "Session information unavailable"}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Appointment #{appointmentNumber}
                  </p>
                </div>

                {/* Connection */}
                <span
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold ${
                    connected
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      connected
                        ? "bg-emerald-500"
                        : "bg-slate-400"
                    }`}
                  />

                  {connected
                    ? "Live updates connected"
                    : "Refresh for latest"}
                </span>
              </div>

              {/* Queue Loading */}
              {queueLoading ? (
                <div className="mt-6 rounded-xl bg-slate-50 p-6 text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-teal-700" />

                  <p className="mt-3 text-sm text-slate-500">
                    Updating queue...
                  </p>
                </div>
              ) : (
                <>
                  {/* Metrics */}
                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Metric
                      label="Now serving"
                      value={`#${currentNumber}`}
                    />

                    <Metric
                      label="Your number"
                      value={`#${appointmentNumber}`}
                    />

                    <Metric
                      label="Patients ahead"
                      value={patientsAhead}
                    />

                    <Metric
                      label="Status"
                      value={readableStatus(
                        selected.appointmentStatus
                      )}
                    />
                  </div>

                  {/* Estimated time */}
                  <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 p-5">
                    <p className="text-sm font-semibold text-slate-700">
                      Estimated consultation time
                    </p>

                    <p className="mt-2 text-lg font-semibold text-slate-900">
                      {estimated
                        ? formatPatientDate(
                            estimated,
                            {
                              dateStyle: "medium",
                              timeStyle: "short",
                            },
                            timeZone
                          )
                        : "Not yet available"}
                    </p>

                    {!estimated && (
                      <p className="mt-2 text-sm text-slate-500">
                        The clinic has not assigned an
                        estimated consultation time yet.
                      </p>
                    )}
                  </div>

                  {/* Being called */}
                  {isBeingCalled && (
                    <div
                      role="status"
                      className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-5"
                    >
                      <h3 className="font-semibold text-emerald-800">
                        Your appointment number is being called!
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-emerald-700">
                        Please proceed according to the
                        clinic instructions.
                      </p>
                    </div>
                  )}

                  {/* In consultation */}
                  {selected.appointmentStatus ===
                    "IN_CONSULTATION" && (
                    <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-5">
                      <p className="font-semibold text-blue-800">
                        You are currently in consultation.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default function PatientQueuePage() {
  return (
    <Suspense
      fallback={
        <section className="rounded-2xl border border-slate-200 bg-white p-8">
          Loading queue...
        </section>
      }
    >
      <QueueContent />
    </Suspense>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
      <p className="text-sm font-medium text-slate-500">
        {label}
      </p>

      <p className="mt-2 break-words text-2xl font-bold text-teal-700">
        {value}
      </p>
    </div>
  );
}