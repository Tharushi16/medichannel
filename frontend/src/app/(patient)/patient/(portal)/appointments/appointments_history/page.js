
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Clock3,
  UserRound,
  Activity,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Video,
  FileText,
  Pill,
  RefreshCw,
  CalendarPlus,
  ChevronRight,
  Stethoscope,
  CreditCard,
  X,
  Search,
  ArrowUpRight,
  ClipboardList,
} from "lucide-react";

import { usePatientTimeZone } from "../../../../../../components/layout/PatientShell";
import { apiFetch, userApiError } from "../../../../../../lib/api";

import {
  formatPatientDate,
  formatSessionRange,
  readableStatus,
  decoratePatientAppointment,
} from "../../../../../../lib/patient";

const FILTERS = [
  { value: "ALL", label: "All appointments" },
  { value: "UPCOMING", label: "Upcoming" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const ACTIVE_STATUSES = [
  "BOOKED",
  "ARRIVED",
  "IN_CONSULTATION",
];

function StatCard({ icon: Icon, label, value, color }) {
  const themes = {
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
    teal: "bg-teal-50 text-teal-700 ring-teal-100",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    red: "bg-rose-50 text-rose-700 ring-rose-100",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-[#0b2e6f]">
            {value}
          </p>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ring-1 ${themes[color]}`}
        >
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    BOOKED: "bg-blue-50 text-blue-700 border-blue-200",
    ARRIVED: "bg-amber-50 text-amber-700 border-amber-200",
    IN_CONSULTATION: "bg-purple-50 text-purple-700 border-purple-200",
    COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
    CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
    NO_SHOW: "bg-slate-100 text-slate-700 border-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${
        styles[status] || "border-slate-200 bg-slate-100 text-slate-700"
      }`}
    >
      {readableStatus(status || "UNKNOWN")}
    </span>
  );
}

function PaymentBadge({ status }) {
  const paid = status === "PAID";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        paid
          ? "bg-emerald-50 text-emerald-700"
          : "bg-amber-50 text-amber-700"
      }`}
    >
      <CreditCard size={13} />
      {readableStatus(status || "UNKNOWN")}
    </span>
  );
}

function DetailItem({ icon: Icon, label, children }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700 ring-1 ring-slate-200">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <div className="mt-1 break-words text-sm font-semibold text-slate-700">
          {children}
        </div>
      </div>
    </div>
  );
}

function PrescriptionList({ prescriptions, legacyPrescription }) {
  if (prescriptions?.length) {
    return (
      <ul className="mt-3 space-y-3">
        {prescriptions.map((item, index) => (
          <li
            key={`${item.name || "medicine"}-${index}`}
            className="rounded-xl border border-slate-200 bg-white p-3"
          >
            <p className="text-sm font-bold text-slate-800">
              {item.name || "Medicine"}
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              {[item.dosage, item.frequency, item.duration]
                .filter(Boolean)
                .join(" · ") || "Prescription details not recorded"}
            </p>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <p className="mt-3 text-sm text-slate-500">
      {legacyPrescription || "No prescription recorded."}
    </p>
  );
}

function SummaryField({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
        {value || "Not recorded"}
      </p>
    </div>
  );
}

function EmptyState({ filter, search }) {
  const hasSearch = Boolean(search.trim());

  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#0b2e6f]">
        {hasSearch ? <Search size={25} /> : <CalendarDays size={27} />}
      </div>

      <h3 className="mt-4 text-lg font-bold text-[#0b2e6f]">
        {hasSearch ? "No matching appointments" : "No appointments found"}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {hasSearch
          ? "Try searching with another doctor name or appointment number."
          : filter === "ALL"
            ? "You haven't booked any appointments yet. Your appointments will appear here."
            : `There are no ${filter.toLowerCase()} appointments to display.`}
      </p>

      {filter === "ALL" && !hasSearch && (
        <Link
          href="/patient/appointments/book_appointment"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0b2e6f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#09265b]"
        >
          <CalendarPlus size={17} />
          Book an appointment
        </Link>
      )}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-4">
      {[1, 2].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-slate-200 p-5"
        >
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-slate-200" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-40 rounded bg-slate-200" />
              <div className="h-3 w-28 rounded bg-slate-100" />
            </div>
            <div className="h-7 w-20 rounded-full bg-slate-100" />
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="h-16 rounded-xl bg-slate-100" />
            <div className="h-16 rounded-xl bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AppointmentsHistoryPage() {
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);

  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const timeZone = usePatientTimeZone();

  const loadHistory = useCallback(async () => {
    setError("");

    try {
      const [items, allSessions, publicDoctors] = await Promise.all([
        apiFetch("/appointments/mine"),
        apiFetch("/sessions"),
        apiFetch("/doctors/public"),
      ]);

      setAppointments(Array.isArray(items) ? items : []);
      setSessions(Array.isArray(allSessions) ? allSessions : []);
      setDoctors(Array.isArray(publicDoctors) ? publicDoctors : []);
    } catch (requestError) {
      setError(
        userApiError(requestError, "Unable to load your appointments.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const rows = useMemo(
    () =>
      appointments.map((item) =>
        decoratePatientAppointment(item, sessions, doctors)
      ),
    [appointments, sessions, doctors]
  );

  const counts = useMemo(
    () => ({
      all: rows.length,
      upcoming: rows.filter((item) =>
        ACTIVE_STATUSES.includes(item.appointmentStatus)
      ).length,
      completed: rows.filter(
        (item) => item.appointmentStatus === "COMPLETED"
      ).length,
      cancelled: rows.filter(
        (item) => item.appointmentStatus === "CANCELLED"
      ).length,
    }),
    [rows]
  );

  const visibleRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    return rows.filter((item) => {
      const status = item.appointmentStatus;

      const matchesFilter =
        filter === "ALL" ||
        (filter === "UPCOMING" && ACTIVE_STATUSES.includes(status)) ||
        status === filter;

      const doctorName = item.doctor?.fullName || "";
      const appointmentNumber = String(item.appointmentNumber ?? "");
      const appointmentId = String(item.id ?? "");

      const matchesSearch =
        !query ||
        doctorName.toLowerCase().includes(query) ||
        appointmentNumber.toLowerCase().includes(query) ||
        appointmentId.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [rows, filter, search]);

  async function handleRefresh() {
    setLoading(true);
    await loadHistory();
  }

  async function cancelAppointment(id) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this appointment?"
    );

    if (!confirmed) return;

    setBusyId(id);
    setError("");

    try {
      await apiFetch(`/appointments/${id}/cancel`, {
        method: "PATCH",
      });

      await loadHistory();
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to cancel this appointment."
        )
      );
    } finally {
      setBusyId(null);
    }
  }

  async function openSummary(appointmentId) {
    setError("");
    setSummary(null);
    setSummaryLoading(true);

    try {
      const data = await apiFetch(
        `/consultations/appointment/${appointmentId}`
      );

      setSummary(data);
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "The consultation summary is not available yet."
        )
      );
    } finally {
      setSummaryLoading(false);
    }
  }

  return (
    <section className="mx-auto max-w-7xl space-y-6 pb-10">
      {/* Page heading */}
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#082c59] via-[#0b4770] to-[#087e83] p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-28 right-32 h-64 w-64 rounded-full bg-teal-300/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-teal-200">
              <CalendarDays size={16} />
              Patient services
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Appointments &amp; History
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">
              Manage your appointments, track booking status and review your
              completed consultations.
            </p>
          </div>

          <Link
            href="/patient/appointments/book_appointment"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0b4770] shadow-sm transition hover:bg-teal-50"
          >
            <CalendarPlus size={18} />
            Book appointment
            <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="relative mt-7 flex flex-wrap gap-3 text-xs font-medium text-blue-100">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2">
            <CheckCircle2 size={14} className="text-teal-200" />
            Appointment tracking
          </span>

          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2">
            <FileText size={14} className="text-teal-200" />
            Consultation records
          </span>
        </div>
      </header>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={CalendarDays}
          label="Total appointments"
          value={counts.all}
          color="blue"
        />

        <StatCard
          icon={Clock3}
          label="Upcoming"
          value={counts.upcoming}
          color="teal"
        />

        <StatCard
          icon={CheckCircle2}
          label="Completed"
          value={counts.completed}
          color="green"
        />

        <StatCard
          icon={XCircle}
          label="Cancelled"
          value={counts.cancelled}
          color="red"
        />
      </div>

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p className="flex-1 leading-6">{error}</p>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className="rounded-md p-1 transition hover:bg-rose-100"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Appointment list */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <ClipboardList size={19} />
                </div>

                <h2 className="text-lg font-bold text-[#0b2e6f]">
                  Your appointments
                </h2>
              </div>

              <p className="mt-2 text-sm text-slate-500">
                {visibleRows.length} of {rows.length} appointment
                {rows.length === 1 ? "" : "s"} displayed
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 sm:w-64">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search doctor or appointment..."
                  aria-label="Search appointments"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
            {FILTERS.map((item) => {
              const active = filter === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  aria-pressed={active}
                  className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-[#0b2e6f] text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 p-4 sm:p-6">
          {loading && <LoadingState />}

          {!loading && visibleRows.length === 0 && (
            <EmptyState filter={filter} search={search} />
          )}

          {!loading &&
            visibleRows.map((item) => {
              const doctorName =
                item.doctor?.fullName ||
                `Doctor #${item.session?.doctorId || "—"}`;

              const status = item.appointmentStatus;

              const canCancel =
                status === "BOOKED" &&
                item.paymentStatus === "PENDING";

              const isActive = ACTIVE_STATUSES.includes(status);

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:border-teal-200 hover:shadow-md sm:p-6"
                >
                  {/* Doctor and appointment status */}
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-teal-50 text-[#0b4770] ring-1 ring-blue-100">
                        <Stethoscope size={23} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="break-words text-base font-bold text-[#0b2e6f]">
                          {doctorName}
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          {item.doctor?.specialisationName ||
                            item.doctor?.specialisation?.name ||
                            "Medical consultation"}
                        </p>

                        <p className="mt-2 text-xs font-semibold text-slate-400">
                          Appointment #{item.appointmentNumber ?? item.id}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <StatusBadge status={status} />
                      <PaymentBadge status={item.paymentStatus} />
                    </div>
                  </div>

                  {/* Appointment details */}
                  <div className="mt-5 grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
                    <DetailItem icon={CalendarDays} label="Session date & time">
                      {item.session
                        ? formatSessionRange(item.session, timeZone)
                        : "Session details unavailable"}
                    </DetailItem>

                    <DetailItem icon={Clock3} label="Estimated appointment">
                      {item.estimatedAt
                        ? formatPatientDate(
                            item.estimatedAt,
                            { dateStyle: "medium", timeStyle: "short" },
                            timeZone
                          )
                        : "Not available"}
                    </DetailItem>

                    <DetailItem icon={Activity} label="Session type">
                      {item.session?.sessionType
                        ? readableStatus(item.session.sessionType)
                        : "Not available"}
                    </DetailItem>

                    <DetailItem icon={CreditCard} label="Payment">
                      {readableStatus(item.paymentStatus || "UNKNOWN")}
                    </DetailItem>
                  </div>

                  {/* Appointment actions */}
                  <div className="mt-5 flex flex-wrap items-center gap-2">

                    <Link
                      href={`/patient/appointments/receipt?appointmentId=${item.id}`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800 transition hover:border-teal-300 hover:bg-teal-100"
                    >
                      <FileText size={16} />
                      View receipt
                      <ChevronRight size={15} />
                    </Link>

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => cancelAppointment(item.id)}
                        disabled={busyId === item.id}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {busyId === item.id ? (
                          <RefreshCw size={16} className="animate-spin" />
                        ) : (
                          <XCircle size={16} />
                        )}

                        {busyId === item.id
                          ? "Cancelling..."
                          : "Cancel appointment"}
                      </button>
                    )}

                    {status === "BOOKED" &&
                      item.paymentStatus !== "PENDING" && (
                        <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-medium leading-5 text-amber-800">
                          <AlertCircle size={15} className="mt-0.5 shrink-0" />
                          Paid appointments require staff cancellation and
                          refund handling.
                        </p>
                      )}

                    {status === "COMPLETED" && (
                      <button
                        type="button"
                        onClick={() => openSummary(item.id)}
                        disabled={summaryLoading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b2e6f] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#09265b] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <FileText size={16} />
                        View consultation summary
                        <ChevronRight size={15} />
                      </button>
                    )}

                    {item.session?.sessionType === "ONLINE" && isActive && (
                      <Link
                        href={`/patient/online_consult?appointmentId=${item.id}`}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
                      >
                        <Video size={16} />
                        Open online consultation
                        <ChevronRight size={15} />
                      </Link>
                    )}

                    {!canCancel &&
                      status !== "COMPLETED" &&
                      !(item.session?.sessionType === "ONLINE" && isActive) &&
                      !(status === "BOOKED" &&
                        item.paymentStatus !== "PENDING") && (
                        <span className="text-xs font-medium text-slate-400">
                          No actions available for this appointment.
                        </span>
                      )}
                  </div>
                </article>
              );
            })}
        </div>
      </section>

      {/* Consultation summary */}
      {summary && (
        <section className="overflow-hidden rounded-2xl border border-teal-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-teal-100 bg-teal-50 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-teal-700 shadow-sm">
                <FileText size={21} />
              </div>

              <div>
                <h2 className="font-bold text-[#0b2e6f]">
                  Consultation summary
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Your completed consultation record
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSummary(null)}
              aria-label="Close consultation summary"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-white hover:text-slate-800"
            >
              <X size={19} />
            </button>
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <SummaryField
              label="Diagnosis"
              value={summary.diagnosisSummary}
            />

            <SummaryField
              label="Advice"
              value={summary.advice}
            />

            <div className="sm:col-span-2">
              <SummaryField
                label="Consultation notes"
                value={summary.consultationNotes}
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
                  <Pill size={18} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    Prescriptions
                  </h3>
                  <p className="text-xs text-slate-500">
                    Medicines prescribed during your consultation
                  </p>
                </div>
              </div>

              <PrescriptionList
                prescriptions={summary.prescriptions}
                legacyPrescription={summary.prescription}
              />
            </div>
          </div>
        </section>
      )}

      {summaryLoading && (
        <div className="flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white p-5 text-sm font-medium text-slate-500">
          <RefreshCw size={18} className="animate-spin text-teal-700" />
          Loading consultation summary...
        </div>
      )}

      {/* Help section */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4 sm:p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0b4770]">
          <UserRound size={19} />
        </div>

        <div>
          <h3 className="text-sm font-bold text-[#0b2e6f]">
            Need assistance?
          </h3>

          <p className="mt-1 text-sm leading-6 text-blue-800">
            For assistance with paid appointments, cancellations or refunds,
            please contact hospital administration.
          </p>
        </div>
      </div>
    </section>
  );
}
