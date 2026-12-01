"use client";

import { useState } from "react";
import Link from "next/link";
import "./dashboard.css";

const INITIAL_APPOINTMENTS = [
  {
    id: "APT-1",
    token: "Token #12",
    ref: "REF-8841-NC",
    doctor: "Dr. Ananya Perera",
    speciality: "Cardiology",
    mode: "PHYSICAL Consultation",
    dateTime: "2026-11-19 Est. 11:12 AM",
    paymentStatus: "Paid",
    queueStatus: "In Queue",
    hasLiveQueue: true,
    hasConsultRoom: true,
  },
  {
    id: "APT-2",
    token: "Token #07",
    ref: "REF-9012-NC",
    doctor: "Dr. Kavindi Jayawardena",
    speciality: "Dermatology",
    mode: "ONLINE Consultation",
    dateTime: "2026-11-20 Est. 11:00 AM",
    paymentStatus: "Paid",
    queueStatus: "Confirmed",
    hasLiveQueue: false,
    hasConsultRoom: true,
  },
];

const PORTAL_TABS = [
  { label: "Overview", href: "/patient/dashboard" },
  { label: "Appointments & History (4)", href: "/patient/appointments/appointments_history" },
  { label: "Live Queue Tracker", href: "/patient/queue" },
  { label: "My Profile", href: "/patient/profile" },
  { label: "Feedback & Alerts", href: "/patient/feedback" },
];

function MediChannelLogo() {
  return (
    <div className="pt-footer-logo">
      <div className="pt-footer-logo-badge">♥</div>
      <span className="pt-footer-brand-name">MediChannel</span>
    </div>
  );
}

export default function PatientPortalPage() {
  const [activeTab, setActiveTab] = useState("Overview");
  const [appointments, setAppointments] = useState(INITIAL_APPOINTMENTS);

  function handleCancelAppointment(id) {
    setAppointments((prev) => prev.filter((apt) => apt.id !== id));
  }

  return (
    <div className="pt-page">
      {/* Top Navigation Bar */}
      <header className="pt-header">
        <div className="pt-container pt-header-inner">
          <Link href="/" className="pt-logo">
            <span className="pt-logo-icon">♥</span>
            <span>
              <strong className="pt-logo-title">MediChannel</strong>
              <small className="pt-logo-sub">Lanka Care Hospital</small>
            </span>
          </Link>

          <nav className="pt-nav">
            <Link href="/" className="pt-nav-link">Home</Link>
            <Link href="/doctors" className="pt-nav-link">Find Doctors</Link>
            <Link href="/specialisations" className="pt-nav-link">Specialisations</Link>
            <Link href="/sessions" className="pt-nav-link">Sessions</Link>
            <Link href="/notices" className="pt-nav-link">Notices &amp; Info</Link>
          </nav>

          <div className="pt-header-actions">
            <Link href="/patient/appointments/book_appointment" className="pt-btn-primary">
              Book Appointment
            </Link>

            <Link href="/patient/profile" className="pt-user-pill">
              <span className="pt-user-badge">AD</span>
              <span className="pt-user-tag">Portal</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-main">
        <div className="pt-container pt-stack">
          {/* Patient Banner */}
          <section className="pt-banner">
            <div className="pt-patient-info">
              <div className="pt-avatar">AD</div>
              <div>
                <div className="pt-name-row">
                  <h1>Ashi Dissanayake</h1>
                  <span className="pt-id-badge">PAT-9042</span>
                </div>
                <div className="pt-meta-row">
                  <span className="pt-blood">Blood Group: O+</span>
                  <span>• +94 77 452 8910</span>
                  <span>• ashi@example.com</span>
                </div>
              </div>
            </div>

            <Link href="/patient/appointments/book_appointment" className="pt-btn-primary">
              + New Appointment
            </Link>
          </section>

          {/* Portal Tabs */}
          <div className="pt-tabs">
            {PORTAL_TABS.map((tab) => {
              const isActive = activeTab === tab.label;
              return (
                <Link
                  key={tab.label}
                  href={tab.href}
                  onClick={() => setActiveTab(tab.label)}
                  className={`pt-tab ${isActive ? "active" : ""}`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>

          {/* 4 Summary Cards */}
          <section className="pt-stats-grid">
            <div className="pt-stat-card">
              <div className="pt-stat-label">UPCOMING VISITS</div>
              <div className="pt-stat-number">{appointments.length}</div>
              <button
                type="button"
                onClick={() => setActiveTab("Appointments & History (4)")}
                className="pt-stat-link"
              >
                Manage bookings →
              </button>
            </div>

            <div className="pt-stat-card">
              <div className="pt-stat-label">LIVE QUEUE STATUS</div>
              <div className="pt-queue-row">
                <span className="pt-serving">#09 Serving</span>
                <span className="pt-your-token">Your token: #12</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("Live Queue Tracker")}
                className="pt-stat-link"
              >
                Open live queue tracker →
              </button>
            </div>

            <div className="pt-stat-card">
              <div className="pt-stat-label">UNREAD ALERTS</div>
              <div className="pt-stat-number">2</div>
              <button
                type="button"
                onClick={() => setActiveTab("Feedback & Alerts")}
                className="pt-stat-link"
              >
                View alert center →
              </button>
            </div>

            <div className="pt-stat-card">
              <div className="pt-stat-label">TOTAL COMPLETED VISITS</div>
              <div className="pt-stat-number">2</div>
              <button
                type="button"
                onClick={() => setActiveTab("Appointments & History (4)")}
                className="pt-stat-link"
              >
                View prescriptions →
              </button>
            </div>
          </section>

          {/* Upcoming Appointments */}
          <section className="pt-appointments-box">
            <div className="pt-box-header">
              <div>
                <h2>Upcoming Appointments</h2>
                <p>Real-time token status, consultation rooms, and appointment controls</p>
              </div>

              <div className="pt-box-actions">
                <Link href="/patient/appointments/appointments_history" className="pt-history-link">
                  See Full History
                </Link>
                <Link href="/patient/appointments/book_appointment" className="pt-btn-primary">
                  + New Appointment
                </Link>
              </div>
            </div>

            {appointments.length === 0 ? (
              <div className="pt-empty-box">
                <p>No upcoming appointments scheduled.</p>
                <Link href="/patient/appointments/book_appointment" className="pt-btn-primary">
                  + Book New Appointment
                </Link>
              </div>
            ) : (
              <div className="pt-apt-list">
                {appointments.map((apt) => (
                  <div key={apt.id} className="pt-apt-card">
                    <div>
                      <div className="pt-apt-badges">
                        <span className="pt-token-badge">{apt.token}</span>
                        <span className="pt-ref-text">{apt.ref}</span>
                        <span className="pt-paid-badge">{apt.paymentStatus}</span>
                        <span className="pt-status-badge">{apt.queueStatus}</span>
                      </div>

                      <h3 className="pt-doc-name">{apt.doctor}</h3>

                      <div className="pt-apt-details">
                        <span className="pt-spec-text">{apt.speciality}</span>
                        <span>•</span>
                        <span>{apt.mode}</span>
                        <span>•</span>
                        <span className="pt-time-text">{apt.dateTime}</span>
                      </div>
                    </div>

                    <div className="pt-apt-actions">
                      {apt.hasLiveQueue && (
                        <Link href="/patient/queue" className="pt-btn-outline">
                          Track Live Queue
                        </Link>
                      )}

                      {apt.hasConsultRoom && (
                        <Link href={`/consult/${apt.ref}`} className="pt-btn-primary">
                          {apt.mode.startsWith("ONLINE")
                            ? "Enter Consultation Room"
                            : "Online Consult Room"}
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCancelAppointment(apt.id)}
                        className="pt-btn-cancel"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Dark Footer */}
      <footer className="pt-footer">
        <div className="pt-footer-grid">
          <div>
            <MediChannelLogo />
            <p className="pt-footer-about">
              JCI-accredited multi-specialty tertiary care hospital delivering
              compassionate clinical excellence, real-time outpatient digital
              queues, and secure telemedicine.
            </p>
            <div>
              <span className="pt-footer-badge">
                🛡️ ISO 9001 &amp; JCI Accredited Facility
              </span>
            </div>
          </div>

          <div>
            <h4 className="pt-footer-heading">PATIENT SERVICES</h4>
            <ul className="pt-footer-list">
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
            <h4 className="pt-footer-heading">CENTERS OF EXCELLENCE</h4>
            <ul className="pt-footer-list">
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
            <h4 className="pt-footer-heading">CONTACT &amp; HOURS</h4>
            <div className="pt-footer-contact">
              <p>📍 No. 148, Hospital Avenue, Western Province, Sri Lanka</p>
              <p className="pt-footer-phone">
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

        <div className="pt-footer-bottom-bar">
          <div className="pt-footer-bottom">
            <span>
              © 2026 MediChannel — Lanka Care Hospital. All rights reserved.
            </span>
            <div className="pt-footer-legal">
              <Link href="/privacy">HIPAA &amp; Patient Privacy Compliant</Link>
              <Link href="/terms">Terms of Care</Link>
              <Link href="/telemedicine">Telemedicine Guidelines</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}