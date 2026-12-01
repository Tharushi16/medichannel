"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import "./appointments_history.css";

const INITIAL_BOOKINGS = [
  {
    id: "APT-8841",
    token: "Token #12",
    ref: "REF-8841-NC",
    status: "In Queue",
    category: "Upcoming",
    paymentLabel: "Payment: Paid (LKR 3,850)",
    doctor: "Dr. Ananya Perera",
    speciality: "Cardiology",
    dateLine:
      "Date: 2026-11-19 (09:00 AM - 12:00 PM) • Est. Time: 11:12 AM • Mode: PHYSICAL",
    reason:
      "Reason: Routine annual cardiac checkup and mild palpitations after exercise.",
    actions: ["cancel"],
    summary: {
      branch: "Colombo Main Hospital · Suite 204, Wing A",
      notes: "Fasting lipid panel and resting ECG ordered prior to consultation.",
    },
  },
  {
    id: "APT-9012",
    token: "Token #07",
    ref: "REF-9012-NC",
    status: "Confirmed",
    category: "Upcoming",
    paymentLabel: "Payment: Paid (LKR 3,150)",
    doctor: "Dr. Kavindi Jayawardena",
    speciality: "Dermatology",
    dateLine:
      "Date: 2026-11-20 (10:00 AM - 01:00 PM) • Est. Time: 11:00 AM • Mode: ONLINE",
    reason:
      "Reason: Follow-up on seasonal skin rash and topical treatment response.",
    actions: ["online", "cancel"],
    summary: {
      branch: "NovaCare Encrypted Telehealth Suite",
      notes:
        "Keep recent daylight photos of affected areas ready for video review.",
    },
  },
  {
    id: "APT-7410",
    token: "Token #05",
    ref: "REF-7410-NC",
    status: "Completed",
    category: "Completed",
    paymentLabel: "Payment: Paid (LKR 2,550)",
    doctor: "Dr. Meera Subramanian",
    speciality: "General Medicine",
    dateLine:
      "Date: 2026-11-05 (05:00 PM - 08:00 PM) • Est. Time: 05:40 PM • Mode: ONLINE",
    reason:
      "Reason: Persistent fatigue, vitamin D deficiency review, and general blood panel.",
    actions: ["summary"],
    summary: {
      diagnosis:
        "Mild Vitamin D insufficiency; CBC & thyroid panel within normal limits.",
      prescription:
        "Cholecalciferol 2000 IU once daily for 8 weeks; repeat CBC in 3 months.",
    },
  },
  {
    id: "APT-6923",
    token: "Token #09",
    ref: "REF-6923-NC",
    status: "Completed",
    category: "Completed",
    paymentLabel: "Payment: Paid (LKR 3,550)",
    doctor: "Dr. Tharindu Wickramasinghe",
    speciality: "Orthopedics",
    dateLine:
      "Date: 2026-10-24 (03:00 PM - 06:00 PM) • Est. Time: 05:00 PM • Mode: PHYSICAL",
    reason:
      "Reason: Right knee discomfort after running and mobility assessment.",
    actions: ["summary"],
    summary: {
      diagnosis:
        "Mild patellofemoral strain; no ligament instability.",
      prescription:
        "Quadriceps strengthening physiotherapy protocol; ice & NSAID PRN.",
    },
  },
];

const FILTERS = ["All", "Upcoming", "Completed", "Cancelled"];

const PORTAL_TABS = [
  { label: "Overview", href: "/patient/overview" },
  {
    label: "Appointments & History",
    href: "/patient/appointments/appointments_history",
  },
  { label: "Live Queue Tracker", href: "/patient/queue" },
  { label: "My Profile", href: "/patient/profile" },
  { label: "Feedback & Alerts", href: "/patient/feedback" },
];

function MediChannelLogo() {
  return (
    <div className="appts-footer-logo">
      <div className="appts-footer-logo-badge">♥</div>
      <span className="appts-footer-brand-name">MediChannel</span>
    </div>
  );
}

function PrescriptionList({ prescriptions, legacyPrescription }) {
  if (prescriptions?.length) {
    return <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-600">{prescriptions.map((item, index) => <li key={`${item.name}-${index}`}><span className="font-semibold">{item.name}</span> — {item.dosage}, {item.frequency}, {item.duration}</li>)}</ul>;
  }
  return <span>{legacyPrescription || "Not recorded"}</span>;
}

/** Loads the patient's persisted appointment history and decorates it with public session details. */
export default function AppointmentsHistoryPage() {
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);
  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedSummary, setSelectedSummary] = useState(null);

  const visibleBookings = useMemo(() => {
    if (activeFilter === "All") return bookings;
    return bookings.filter((b) => b.category === activeFilter);
  }, [bookings, activeFilter]);

  const handleCancelBooking = (id) => {
    setBookings((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "Cancelled",
              category: "Cancelled",
              actions: [],
            }
          : item
      )
    );
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "In Queue":
        return "in-queue";
      case "Confirmed":
        return "confirmed";
      case "Completed":
        return "completed";
      case "Cancelled":
        return "cancelled";
      default:
        return "";
    }
  }

  return <PatientShell title="Appointments & history" subtitle="Your appointments are loaded directly from the MediChannel database.">
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <div className="mb-5 flex flex-wrap gap-2">{FILTERS.map((value) => <button key={value} type="button" onClick={() => setFilter(value)} className={`rounded-lg px-3 py-2 text-sm ${filter === value ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-700"}`}>{value === "ALL" ? "All" : value.replace("_", " ")}</button>)}</div>
      {loading && <p className="text-slate-500">Loading appointments...</p>}
      {!loading && visibleRows.length === 0 && <p className="rounded-lg bg-slate-50 p-4 text-slate-600">No appointments found for this filter.</p>}
      <div className="space-y-4">{visibleRows.map((item) => <article key={item.id} className="rounded-xl border border-slate-200 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{item.doctor?.fullName || `Doctor #${item.session?.doctorId || "—"}`}</h2><p className="text-sm text-slate-500">{item.doctor?.specialisationName || ""} · Appointment #{item.appointmentNumber}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{readableStatus(item.appointmentStatus)}</span></div>
        <p className="mt-3 text-sm text-slate-600">{item.session ? `${formatSessionRange(item.session, timeZone)} · ${item.session.sessionType}` : "Session details unavailable"}</p>
        <p className="mt-1 text-sm text-slate-500">Estimated time: {formatPatientDate(item.estimatedAt, { dateStyle: "medium", timeStyle: "short" }, timeZone)} · Payment: {readableStatus(item.paymentStatus)}</p>
        <div className="mt-4 flex flex-wrap gap-2">{item.appointmentStatus === "BOOKED" && <button type="button" onClick={() => cancelAppointment(item.id)} disabled={busyId === item.id} className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50">{busyId === item.id ? "Cancelling..." : "Cancel appointment"}</button>}{item.appointmentStatus === "COMPLETED" && <button type="button" onClick={() => openSummary(item.id)} className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-white">View consultation summary</button>}{item.session?.sessionType === "ONLINE" && ["BOOKED", "ARRIVED", "IN_CONSULTATION"].includes(item.appointmentStatus) && <Link href={`/patient/online_consult?appointmentId=${item.id}`} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white">Open online consultation</Link>}</div>
      </article>)}</div>
    </section>
    {summary && <section className="mt-5 rounded-2xl border border-teal-200 bg-teal-50 p-5"><div className="flex justify-between gap-3"><h2 className="text-lg font-semibold">Consultation summary</h2><button type="button" onClick={() => setSummary(null)} className="text-sm text-teal-800">Close</button></div><dl className="mt-4 grid gap-4 md:grid-cols-2">{[["Diagnosis", summary.diagnosisSummary], ["Advice", summary.advice], ["Consultation notes", summary.consultationNotes]].map(([label, value]) => <div key={label}><dt className="text-sm font-semibold text-slate-700">{label}</dt><dd className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{value || "Not recorded"}</dd></div>)}<div><dt className="text-sm font-semibold text-slate-700">Prescriptions</dt><dd><PrescriptionList prescriptions={summary.prescriptions} legacyPrescription={summary.prescription} /></dd></div></dl></section>}
  </PatientShell>;
}
