
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Clock,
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

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    teal: "bg-teal-50 text-teal-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-rose-50 text-rose-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold text-[#0b2e6f]">
            {value}
          </p>
        </div>

        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${colors[color]}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    BOOKED: "bg-blue-50 text-blue-700 border-blue-100",
    ARRIVED: "bg-amber-50 text-amber-700 border-amber-100",
    IN_CONSULTATION: "bg-purple-50 text-purple-700 border-purple-100",
    COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-100",
    CANCELLED: "bg-rose-50 text-rose-700 border-rose-100",
    NO_SHOW: "bg-slate-100 text-slate-700 border-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${
        styles[status] || "border-slate-200 bg-slate-100 text-slate-700"
      }`}
    >
      {readableStatus(status)}
    </span>
  );
}

function PaymentBadge({ status }) {
  const paid = status === "PAID";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
        paid
          ? "bg-emerald-50 text-emerald-700"
          : "bg-amber-50 text-amber-700"
      }`}
    >
      <CreditCard size={13} />
      {readableStatus(status)}
    </span>
  );
}

function PrescriptionList({ prescriptions, legacyPrescription }) {
  if (prescriptions?.length) {
    return (
      <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-slate-600">
        {prescriptions.map((item, index) => (
          <li key={`${item.name}-${index}`}>
            <span className="font-semibold text-slate-800">
              {item.name}
            </span>
            {" — "}
            {item.dosage}, {item.frequency}, {item.duration}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <p className="mt-2 text-sm text-slate-500">
      {legacyPrescription || "No prescription recorded."}
    </p>
  );
}

function SummaryField({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
        {value || "Not recorded"}
      </p>
    </div>
  );
}

function EmptyState({ filter }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
        <CalendarDays size={27} />
      </div>

      <h3 className="mt-4 text-lg font-bold text-[#0b2e6f]">
        No appointments found
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {filter === "ALL"
          ? "You haven't booked any appointments yet."
          : `There are no ${filter.toLowerCase().replace("_", " ")} appointments to display.`}
      </p>

      {filter === "ALL" && (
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

export default function AppointmentsHistoryPage() {
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);

  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const timeZone = usePatientTimeZone();

  async function loadHistory() {
    setError("");

    try {
      const [items, allSessions, publicDoctors] = await Promise.all([
        apiFetch("/appointments/mine"),
        apiFetch("/sessions"),
        apiFetch("/doctors/public"),
      ]);

      setAppointments(items || []);
      setSessions(allSessions || []);
      setDoctors(publicDoctors || []);
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to load your appointments."
        )
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  const rows = useMemo(
    () =>
      appointments.map((item) =>
        decoratePatientAppointment(item, sessions, doctors)
      ),
    [appointments, sessions, doctors]
  );

  const counts = useMemo(() => {
    return {
      all: rows.length,
      upcoming: rows.filter((item) =>
        ["BOOKED", "ARRIVED", "IN_CONSULTATION"].includes(
          item.appointmentStatus
        )
      ).length,
      completed: rows.filter(
        (item) => item.appointmentStatus === "COMPLETED"
      ).length,
      cancelled: rows.filter(
        (item) => item.appointmentStatus === "CANCELLED"
      ).length,
    };
  }, [rows]);

  const visibleRows = useMemo(
    () =>
      rows.filter(
        (item) =>
          filter === "ALL" ||
          (filter === "UPCOMING"
            ? ["BOOKED", "ARRIVED", "IN_CONSULTATION"].includes(
                item.appointmentStatus
              )
            : item.appointmentStatus === filter)
      ),
    [rows, filter]
  );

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
    setSummaryLoading(true);
    setSummary(null);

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
    <section className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-teal-700">
            <CalendarDays size={17} />
            Patient services
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0b2e6f] sm:text-3xl">
            Appointments &amp; History
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            View your upcoming appointments and previous consultations.
          </p>
        </div>

        <Link
          href="/patient/appointments/book_appointment"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b2e6f] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#09265b]"
        >
          <CalendarPlus size={18} />
          Book appointment
        </Link>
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
          icon={Clock}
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

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p className="flex-1">{error}</p>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Appointment list */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-[#0b2e6f]">
                Your appointments
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {visibleRows.length} appointment
                {visibleRows.length === 1 ? "" : "s"} displayed
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setLoading(true);
                loadHistory();
              }}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          {/* Filters */}
          <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
            {FILTERS.map((item) => {
              const active = filter === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-[#0b2e6f] text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 p-4 sm:p-6">
          {loading && (
            <div className="flex items-center justify-center gap-3 py-12 text-sm font-medium text-slate-500">
              <RefreshCw size={19} className="animate-spin text-teal-700" />
              Loading your appointments...
            </div>
          )}

          {!loading && visibleRows.length === 0 && (
            <EmptyState filter={filter} />
          )}

          {!loading &&
            visibleRows.map((item) => {
              const doctorName =
                item.doctor?.fullName ||
                `Doctor #${item.session?.doctorId || "—"}`;

              const canCancel =
                item.appointmentStatus === "BOOKED" &&
                item.paymentStatus === "PENDING";

              const isActive = [
                "BOOKED",
                "ARRIVED",
                "IN_CONSULTATION",
              ].includes(item.appointmentStatus);

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-teal-200 hover:shadow-md sm:p-6"
                >
                  {/* Doctor and status */}
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#0b2e6f]">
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

                        <p className="mt-1 text-xs font-medium text-slate-400">
                          Appointment #{item.appointmentNumber}
                        </p>
                      </div>
                    </div>

                    <StatusBadge status={item.appointmentStatus} />
                  </div>

                  {/* Appointment details */}
                  <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <CalendarDays
                        size={18}
                        className="mt-0.5 shrink-0 text-teal-700"
                      />

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Session date and time
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-700">
                          {item.session
                            ? formatSessionRange(item.session, timeZone)
                            : "Session details unavailable"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Clock
                        size={18}
                        className="mt-0.5 shrink-0 text-teal-700"
                      />

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Estimated appointment time
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-700">
                          {formatPatientDate(
                            item.estimatedAt,
                            { dateStyle: "medium", timeStyle: "short" },
                            timeZone
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Activity
                        size={18}
                        className="mt-0.5 shrink-0 text-teal-700"
                      />

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Session type
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-700">
                          {readableStatus(item.session?.sessionType)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <CreditCard
                        size={18}
                        className="mt-0.5 shrink-0 text-teal-700"
                      />

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Payment status
                        </p>

                        <div className="mt-1">
                          <PaymentBadge status={item.paymentStatus} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => cancelAppointment(item.id)}
                        disabled={busyId === item.id}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                      >
                        <XCircle size={16} />
                        {busyId === item.id
                          ? "Cancelling..."
                          : "Cancel appointment"}
                      </button>
                    )}

                    {item.appointmentStatus === "BOOKED" &&
                      item.paymentStatus !== "PENDING" && (
                        <p className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                          <AlertCircle size={15} />
                          Paid appointments require staff cancellation and refund handling.
                        </p>
                      )}

                    {item.appointmentStatus === "COMPLETED" && (
                      <button
                        type="button"
                        onClick={() => openSummary(item.id)}
                        disabled={summaryLoading}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b2e6f] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#09265b] disabled:opacity-50"
                      >
                        <FileText size={16} />
                        View consultation summary
                      </button>
                    )}

                    {item.session?.sessionType === "ONLINE" &&
                      isActive && (
                        <Link
                          href={`/patient/online_consult?appointmentId=${item.id}`}
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
                        >
                          <Video size={16} />
                          Open online consultation
                          <ChevronRight size={15} />
                        </Link>
                      )}

                    {!canCancel &&
                      item.appointmentStatus !== "COMPLETED" &&
                      !(item.session?.sessionType === "ONLINE" && isActive) && (
                        <span className="text-xs text-slate-400">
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
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-teal-700">
                <FileText size={21} />
              </div>

              <div>
                <h2 className="font-bold text-[#0b2e6f]">
                  Consultation summary
                </h2>
                <p className="text-xs text-slate-500">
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

            <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2">
              <div className="flex items-center gap-2">
                <Pill size={18} className="text-teal-700" />
                <h3 className="text-sm font-bold text-slate-800">
                  Prescriptions
                </h3>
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
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
          <RefreshCw size={17} className="animate-spin text-teal-700" />
          Loading consultation summary...
        </div>
      )}

      {/* Help */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
        <UserRound size={19} className="mt-0.5 shrink-0" />
        <p>
          If you need assistance with a paid appointment, cancellation,
          or refund, please contact hospital administration.
        </p>
      </div>
    </section>
  );
}
