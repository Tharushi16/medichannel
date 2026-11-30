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
  };

  return (
    <div className="appts-page">
      {/* Top White Navigation Bar */}
      <header className="top-nav">
        <div className="container-box top-nav-inner">
          <Link href="/" className="brand-link">
            <div className="brand-box">
              <svg
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8.5 12h2l1-2 1.5 4 1-2h1.5"
                />
              </svg>
            </div>
            <div>
              <span className="brand-name">MediChannel</span>
              <span className="brand-sub">LANKA CARE HOSPITAL</span>
            </div>
          </Link>

          <nav className="nav-links">
            <Link href="/">Home</Link>
            <Link href="/doctors">Find Doctors</Link>
            <Link href="/specialisations">Specialisations</Link>
            <Link href="/sessions">Sessions</Link>
            <Link href="/notices">Notices &amp; Info</Link>
          </nav>

          <div className="nav-actions">
            <Link
              href="/patient/appointments/book_appointment"
              className="btn-book"
            >
              <span>Book Appointment</span>
            </Link>

            <Link
              href="/portal/feedback"
              aria-label="Notifications"
              className="bell-link"
            >
              🔔
              <span className="bell-badge">2</span>
            </Link>

            <Link href="/patient/profile" className="portal-pill">
              <span className="portal-avatar">AD</span>
              <span className="portal-tag">Portal</span>
            </Link>

            <Link
              href="/patient/login"
              aria-label="Sign Out"
              title="Sign Out"
              className="signout-link"
            >
              ⎋
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="appts-main">
        <div className="container-box appts-stack">
          {/* Patient Identity Banner */}
          <div className="identity-banner">
            <div className="identity-left">
              <div className="identity-avatar">AD</div>
              <div>
                <div className="identity-name-row">
                  <h2 className="identity-name">Ashi Dissanayake</h2>
                  <span className="pat-badge">PAT-9042</span>
                </div>

                <div className="identity-meta">
                  <span style={{ fontWeight: 600, color: "#fb7185" }}>
                    Blood Group: O+
                  </span>
                  <span>•</span>
                  <span>+94 77 452 8910</span>
                  <span>•</span>
                  <span>ashi@example.com</span>
                </div>
              </div>
            </div>

            <Link
              href="/patient/appointments/book_appointment"
              className="btn-new-appt"
            >
              <span>+ New Appointment</span>
            </Link>
          </div>

          {/* Portal Sub-Tabs Bar */}
          <div className="tabs-bar">
            {PORTAL_TABS.map((tab) => {
              const isCurrent = tab.label === "Appointments & History";
              const labelText = isCurrent
                ? `Appointments & History (${bookings.length})`
                : tab.label;

              return (
                <Link
                  key={tab.label}
                  href={tab.href}
                  className={`tab-link ${isCurrent ? "active" : ""}`}
                >
                  <span>{labelText}</span>
                </Link>
              );
            })}
          </div>

          {/* Appointments & Booking History Card */}
          <div className="appts-card">
            <div className="appts-header">
              <div>
                <h1 className="appts-title">
                  Appointments &amp; Booking History
                </h1>
                <p className="appts-sub">
                  View appointment statuses, payment receipts, online consultation
                  summaries, or cancel upcoming bookings.
                </p>
              </div>

              <div className="filter-group">
                {FILTERS.map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setActiveFilter(filter)}
                    className={`filter-btn ${
                      activeFilter === filter ? "active" : ""
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            <div className="booking-list">
              {visibleBookings.length === 0 ? (
                <div className="empty-box">
                  No appointments found in the{" "}
                  <strong style={{ color: "#ffffff" }}>{activeFilter}</strong>{" "}
                  category.
                </div>
              ) : (
                visibleBookings.map((booking) => (
                  <div key={booking.id} className="booking-item">
                    <div>
                      <div className="booking-badges">
                        <span className="token-pill">{booking.token}</span>
                        <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                          {booking.ref}
                        </span>
                        <span
                          className={`status-pill ${getStatusClass(
                            booking.status
                          )}`}
                        >
                          {booking.status}
                        </span>
                        <span className="payment-pill">
                          {booking.paymentLabel}
                        </span>
                      </div>

                      <h2 className="doc-heading">
                        {booking.doctor}{" "}
                        <span className="doc-spec">
                          - {booking.speciality}
                        </span>
                      </h2>

                      <p
                        style={{
                          margin: "4px 0",
                          fontSize: "12px",
                          color: "#cbd5e1",
                          fontWeight: 500,
                        }}
                      >
                        {booking.dateLine}
                      </p>

                      <p
                        style={{
                          margin: "4px 0 0",
                          fontSize: "12px",
                          color: "#94a3b8",
                        }}
                      >
                        {booking.reason}
                      </p>
                    </div>

                    <div className="booking-actions">
                      {booking.actions.includes("online") && (
                        <Link
                          href={`/consult/${booking.ref}`}
                          className="btn-action-teal"
                        >
                          <span>📹</span>
                          <span>Join Online Room</span>
                        </Link>
                      )}

                      {booking.actions.includes("summary") && (
                        <button
                          type="button"
                          onClick={() => setSelectedSummary(booking)}
                          className="btn-action-teal"
                        >
                          <span>📄</span>
                          <span>Consultation &amp; Rx</span>
                        </button>
                      )}

                      {booking.actions.includes("cancel") && (
                        <button
                          type="button"
                          onClick={() => handleCancelBooking(booking.id)}
                          className="btn-cancel-appt"
                        >
                          Cancel Appointment
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Dark Footer */}
      <footer className="appts-footer">
        <div className="appts-footer-grid">
          <div>
            <MediChannelLogo />
            <p className="appts-footer-about">
              JCI-accredited multi-specialty tertiary care hospital delivering
              compassionate clinical excellence, real-time outpatient digital
              queues, and secure telemedicine.
            </p>
            <div>
              <span className="appts-footer-badge">
                🛡️ ISO 9001 &amp; JCI Accredited Facility
              </span>
            </div>
          </div>

          <div>
            <h4 className="appts-footer-heading">PATIENT SERVICES</h4>
            <ul className="appts-footer-list">
              <li>
                <Link href="/doctors">Find a Specialist</Link>
              </li>
              <li>
                <Link href="/sessions">OPD &amp; Telemedicine Sessions</Link>
              </li>
              <li>
                <Link href="/book">Book an Appointment</Link>
              </li>
              <li>
                <Link href="/portal/queue">Live Queue Tracker</Link>
              </li>
              <li>
                <Link href="/notices">Hospital Notices &amp; Accreditation</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="appts-footer-heading">CENTERS OF EXCELLENCE</h4>
            <ul className="appts-footer-list">
              <li>
                <Link href="/doctors?speciality=Cardiology">
                  Cardiology Institute
                </Link>
              </li>
              <li>
                <Link href="/doctors?speciality=Dermatology">
                  Dermatology Institute
                </Link>
              </li>
              <li>
                <Link href="/doctors?speciality=Neurology">
                  Neurology Institute
                </Link>
              </li>
              <li>
                <Link href="/doctors?speciality=Pediatrics">
                  Pediatrics Institute
                </Link>
              </li>
              <li>
                <Link href="/doctors?speciality=Orthopedics">
                  Orthopedics Institute
                </Link>
              </li>
              <li>
                <Link href="/doctors?speciality=General%20Medicine">
                  General Medicine Institute
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="appts-footer-heading">CONTACT &amp; HOURS</h4>
            <div className="appts-footer-contact">
              <p>📍 No. 148, Hospital Avenue, Western Province, Sri Lanka</p>
              <p className="appts-footer-phone">
                📞 General: +94 11 269 1100 | Emergency: 1990
              </p>
              <p>✉️ care@medichannel.lk</p>
              <p style={{ paddingTop: "4px" }}>
                🕒{" "}
                <strong style={{ color: "#e2e8f0" }}>OPD Clinics:</strong> 07:30
                AM – 09:30 PM
                <span
                  style={{
                    paddingLeft: "20px",
                    display: "block",
                    color: "#94a3b8",
                  }}
                >
                  Emergency &amp; Pharmacy: 24 Hours / 7 Days
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="appts-footer-bottom-bar">
          <div className="appts-footer-bottom">
            <span>
              © 2026 MediChannel — Lanka Care Hospital. All rights reserved.
            </span>
            <div className="appts-footer-legal">
              <Link href="/privacy">HIPAA &amp; Patient Privacy Compliant</Link>
              <Link href="/terms">Terms of Care</Link>
              <Link href="/telemedicine">Telemedicine Guidelines</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Consultation & Rx Modal */}
      {selectedSummary && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    color: "#2dd4bf",
                  }}
                >
                  {selectedSummary.ref} · {selectedSummary.token}
                </span>
                <h3
                  style={{
                    margin: "4px 0 0",
                    fontSize: "18px",
                    fontWeight: 800,
                    color: "#ffffff",
                  }}
                >
                  {selectedSummary.doctor} — {selectedSummary.speciality}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSummary(null)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#94a3b8",
                  fontSize: "18px",
                  fontWeight: 700,
                  cursor: "pointer",
                  padding: "0 8px",
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                marginTop: "16px",
                fontSize: "13px",
                color: "#cbd5e1",
              }}
            >
              <p style={{ margin: 0, fontSize: "12px", color: "#94a3b8" }}>
                {selectedSummary.dateLine}
              </p>

              <div className="modal-box">
                <span
                  style={{
                    display: "block",
                    fontSize: "11px",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: "#94a3b8",
                  }}
                >
                  Clinical Summary
                </span>
                <p style={{ margin: "4px 0 0", color: "#f1f5f9" }}>
                  {selectedSummary.summary?.diagnosis}
                </p>
              </div>

              <div className="modal-box-teal">
                <span
                  style={{
                    display: "block",
                    fontSize: "11px",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: "#5eead4",
                  }}
                >
                  Prescription &amp; Care Plan
                </span>
                <p style={{ margin: "4px 0 0", color: "#f1f5f9" }}>
                  {selectedSummary.summary?.prescription}
                </p>
              </div>
            </div>

            <div
              style={{
                marginTop: "24px",
                display: "flex",
                justifyContent: "flex-end",
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedSummary(null)}
                className="btn-action-teal"
                style={{ padding: "10px 20px" }}
              >
                Close Summary
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}