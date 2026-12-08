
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
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Stethoscope,
  Ticket,
  Users,
  Wifi,
  WifiOff,
  HeartPulse,
  ClipboardList,
} from "lucide-react";

import { apiFetch, userApiError } from "../../../../../lib/api";
import { connectRealtime } from "../../../../../lib/realtime";
import {
  formatPatientDate,
  formatSessionRange,
  readableStatus,
} from "../../../../../lib/patient";
import "./queue.css";

const ACTIVE_STATUSES = [
  "BOOKED",
  "ARRIVED",
  "IN_CONSULTATION",
];

function sameId(a, b) {
  return String(a) === String(b);
}

function getStatusStyle(status) {
  switch (status) {
    case "ARRIVED":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    case "IN_CONSULTATION":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "CANCELLED":
      return "bg-rose-50 text-rose-700 ring-rose-200";
    case "COMPLETED":
      return "bg-slate-100 text-slate-700 ring-slate-200";
    default:
      return "bg-amber-50 text-amber-700 ring-amber-200";
  }
}

function MetricCard({ icon: Icon, label, value, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-5 text-sm font-medium text-slate-500">
        {label}
      </p>

      <p className="mt-1 break-words text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      {description && (
        <p className="mt-2 text-xs text-slate-500">
          {description}
        </p>
      )}
    </div>
  );
}

function LoadingPanel({ message = "Loading queue information..." }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50">
        <RefreshCw className="animate-spin text-teal-700" size={26} />
      </div>

      <p className="mt-5 font-semibold text-slate-800">
        {message}
      </p>

      <p className="mt-1 text-sm text-slate-500">
        Please wait while we retrieve your information.
      </p>
    </div>
  );
}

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
  const selectedIdRef = useRef("");

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const activeAppointments = useMemo(
    () =>
      appointments.filter((item) =>
        ACTIVE_STATUSES.includes(item.appointmentStatus)
      ),
    [appointments]
  );

  const selected = useMemo(
    () =>
      activeAppointments.find((item) =>
        sameId(item.id, selectedId)
      ) || null,
    [activeAppointments, selectedId]
  );

  const session = useMemo(() => {
    if (!selected) return null;

    return (
      sessions.find((item) =>
        sameId(item.id, selected.sessionId)
      ) || null
    );
  }, [selected, sessions]);

  const doctor = useMemo(() => {
    if (!session) return null;

    return (
      doctors.find((item) =>
        sameId(item.id, session.doctorId)
      ) || null
    );
  }, [session, doctors]);

  const load = useCallback(async () => {
    const requestId = ++requestRef.current;

    setLoading(true);
    setError("");

    try {
      const [patient, appointmentData, sessionData, doctorData] =
        await Promise.all([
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
        usable.find((item) =>
          sameId(item.id, requestedAppointmentId)
        ) ||
        usable.find((item) =>
          sameId(item.id, selectedIdRef.current)
        ) ||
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
          `/queue/sessions/${chosen.sessionId}/mine`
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
  }, [requestedAppointmentId]);

  useEffect(() => {
    load();
  }, [load]);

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
        `/queue/sessions/${appointment.sessionId}/mine`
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

  const handleAppointmentChange = async (value) => {
    setSelectedId(value);
    setQueue([]);
    setError("");

    const next = activeAppointments.find((item) =>
      sameId(item.id, value)
    );

    if (next) {
      await loadSelectedQueue(next);
    }
  };

  // Live queue updates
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
          "/user/queue/queue-updates",
          (update) => {
            if (!active || !update) return;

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

              const exists = current.some((item) =>
                sameId(item.appointmentId, update.appointmentId)
              );

              if (!exists) return current;

              return current.map((item) =>
                sameId(item.appointmentId, update.appointmentId)
                  ? { ...item, ...update }
                  : item
              );
            });
          }
        );

        unsubscribeRef.current = unsubscribe;
      } catch {
        if (active) setConnected(false);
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

  const record = useMemo(() => {
    if (!selected) return null;

    return (
      queue.find((item) =>
        sameId(item.appointmentId, selected.id)
      ) || null
    );
  }, [queue, selected]);

  const currentNumber =
    record?.nowServingNumber ??
    session?.nowServingNumber ??
    0;

  const appointmentNumber =
    record?.appointmentNumber ??
    selected?.appointmentNumber ??
    0;

  const patientsAhead = Math.max(
    0,
    Number(appointmentNumber) - Number(currentNumber)
  );

  const estimated =
    record?.estimatedAt ||
    selected?.estimatedAt ||
    null;

  const isBeingCalled =
    Number(appointmentNumber) > 0 &&
    Number(currentNumber) === Number(appointmentNumber) &&
    selected?.appointmentStatus !== "IN_CONSULTATION";

  const status = selected?.appointmentStatus;

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 pb-10">

      {/* Page heading */}
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#073f46] via-[#075b60] to-[#087e7b] p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-teal-50">
              <Activity size={14} />
              Patient queue tracking
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Track your appointment
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-teal-50/90 sm:text-base">
              Stay updated with your consultation queue, current
              serving number and estimated consultation time.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden h-20 w-20 items-center justify-center rounded-2xl border border-white/20 bg-white/10 sm:flex">
              <HeartPulse size={42} strokeWidth={1.5} />
            </div>

            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 shrink-0" size={19} />
          <div>
            <p className="font-semibold">Unable to update queue</p>
            <p className="mt-1">{error}</p>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingPanel />
      ) : (
        <>
          {/* Appointment selector */}
          {activeAppointments.length > 1 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <label
                htmlFor="appointment-select"
                className="mb-2 block text-sm font-bold text-slate-800"
              >
                Select an appointment
              </label>

              <select
                id="appointment-select"
                value={selectedId}
                onChange={(event) =>
                  handleAppointmentChange(event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-100"
              >
                {activeAppointments.map((item) => (
                  <option key={item.id} value={String(item.id)}>
                    Appointment #{item.appointmentNumber} ·{" "}
                    {readableStatus(item.appointmentStatus)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!selected ? (
            /* Empty state */
            <div className="rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-teal-50 text-teal-700">
                <ClipboardList size={38} strokeWidth={1.5} />
              </div>

              <h2 className="mt-6 text-2xl font-bold text-slate-900">
                No active queue
              </h2>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                You currently do not have an active appointment
                to track. Book an appointment to see your queue
                information here.
              </p>

              <Link
                href="/patient/appointments/book_appointment"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800"
              >
                Book an appointment
                <ArrowRight size={17} />
              </Link>
            </div>
          ) : (
            <>
              {/* Doctor and appointment details */}
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                      <Stethoscope size={27} />
                    </div>

                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                        {doctor?.specialisationName || "Consultation"}
                      </p>

                      <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                        {doctor?.fullName || "Doctor"}
                      </h2>

                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays size={15} />
                          {session
                            ? formatSessionRange(session, timeZone)
                            : "Session information unavailable"}
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <Ticket size={15} />
                          Appointment #{appointmentNumber}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-2 text-xs font-bold ring-1 ring-inset ${getStatusStyle(status)}`}
                    >
                      {readableStatus(status)}
                    </span>

                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${
                        connected
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {connected ? (
                        <Wifi size={14} />
                      ) : (
                        <WifiOff size={14} />
                      )}
                      {connected ? "Live connected" : "Live disconnected"}
                    </span>
                  </div>
                </div>
              </div>

              {queueLoading ? (
                <LoadingPanel message="Updating your queue..." />
              ) : (
                <>
                  {/* Queue metrics */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                      icon={Activity}
                      label="Now serving"
                      value={`#${currentNumber}`}
                      description="Current consultation number"
                    />

                    <MetricCard
                      icon={Ticket}
                      label="Your number"
                      value={`#${appointmentNumber}`}
                      description="Your appointment queue number"
                    />

                    <MetricCard
                      icon={Users}
                      label="Patients ahead"
                      value={patientsAhead}
                      description="Based on queue numbers"
                    />

                    <MetricCard
                      icon={CheckCircle2}
                      label="Appointment status"
                      value={readableStatus(status)}
                      description="Your current appointment status"
                    />
                  </div>

                  {/* Estimated consultation time */}
                  <div className="overflow-hidden rounded-3xl border border-teal-200 bg-gradient-to-br from-teal-50 to-white shadow-sm">
                    <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
                      <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-100 text-teal-800">
                          <Clock3 size={25} />
                        </div>

                        <div>
                          <p className="text-sm font-bold text-teal-900">
                            Estimated consultation time
                          </p>

                          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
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

                          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                            {estimated
                              ? "This is the current estimated time for your consultation. It may change as the queue progresses."
                              : "The clinic has not assigned an estimated consultation time yet. Please check again later."}
                          </p>
                        </div>
                      </div>

                      <div className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white text-teal-700 shadow-sm sm:flex">
                        <Clock3 size={34} />
                      </div>
                    </div>
                  </div>

                  {/* Being called */}
                  {isBeingCalled && (
                    <div
                      role="status"
                      className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                          <CheckCircle2 size={24} />
                        </div>

                        <div>
                          <h3 className="font-bold text-emerald-900">
                            Your appointment number is being called!
                          </h3>

                          <p className="mt-1 text-sm leading-6 text-emerald-800">
                            Your queue number has reached the current
                            serving number. Please proceed according
                            to the clinic instructions.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* In consultation */}
                  {status === "IN_CONSULTATION" && (
                    <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5 sm:p-6">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                          <Stethoscope size={23} />
                        </div>

                        <div>
                          <h3 className="font-bold text-blue-900">
                            Your consultation is in progress
                          </h3>

                          <p className="mt-1 text-sm leading-6 text-blue-800">
                            You are currently with the doctor.
                            Please follow the clinic instructions.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Footer information */}
                  <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-sm font-bold text-slate-800">
                        Need to check another appointment?
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        You can view your appointment details from
                        your appointment history.
                      </p>
                    </div>

                    <Link
                      href="/patient/appointments/appointments_history"
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800"
                    >
                      Appointment history
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}

export default function PatientQueuePage() {
  return (
    <Suspense
      fallback={<LoadingPanel message="Loading patient queue..." />}
    >
      <QueueContent />
    </Suspense>
  );
}
