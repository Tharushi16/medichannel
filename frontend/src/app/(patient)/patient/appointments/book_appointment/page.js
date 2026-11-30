"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import "./book_appointment.css";

const INITIAL_ALERTS = [
  {
    id: "ALT-1",
    type: "BOOKING ALERT",
    category: "BOOKING UPDATE",
    title: "Queue Moving Fast — Dr. Ananya Perera",
    time: "2 mins ago",
    message:
      "Token #09 is currently being served. Your token is #12 (3 patients ahead, ~36 mins wait).",
    unread: true,
    variant: "booking",
  },
  {
    id: "ALT-2",
    type: "DELAY ALERT",
    category: "DELAY NOTICE",
    title: "Minor Session Delay Notice (10 mins)",
    time: "1 hour ago",
    message:
      "Dr. Rohan Silva's afternoon Neurology clinic on Nov 19 will start at 02:10 PM due to an inpatient round.",
    unread: true,
    variant: "delay",
  },
  {
    id: "ALT-3",
    type: "BOOKING ALERT",
    category: "BOOKING UPDATE",
    title: "Online Consultation Confirmed",
    time: "Yesterday",
    message:
      "Your ONLINE session with Dr. Kavindi Jayawardena (REF-9012-NC) is confirmed for Nov 20 at 11:00 AM.",
    unread: false,
    variant: "booking",
  },
];

const SPECIALISATIONS = [
  "All Departments",
  "Cardiology",
  "Dermatology",
  "Neurology",
  "Pediatrics",
  "Orthopedics",
  "General Medicine",
];

const SPECIALISTS = [
  {
    id: "DR-ANANYA",
    initials: "AP",
    name: "Dr. Ananya Perera",
    speciality: "Cardiology",
    experience: "14 Years",
    fee: "LKR 3,500",
    rating: "4.9",
  },
  {
    id: "DR-KAVINDI",
    initials: "KJ",
    name: "Dr. Kavindi Jayawardena",
    speciality: "Dermatology",
    experience: "11 Years",
    fee: "LKR 3,150",
    rating: "4.8",
  },
  {
    id: "DR-ROHAN",
    initials: "RS",
    name: "Dr. Rohan Silva",
    speciality: "Neurology",
    experience: "16 Years",
    fee: "LKR 4,000",
    rating: "4.9",
  },
  {
    id: "DR-NIMAL",
    initials: "NP",
    name: "Dr. Nimal Perera",
    speciality: "Pediatrics",
    experience: "12 Years",
    fee: "LKR 3,000",
    rating: "4.8",
  },
  {
    id: "DR-THARINDU",
    initials: "TW",
    name: "Dr. Tharindu Wickramasinghe",
    speciality: "Orthopedics",
    experience: "15 Years",
    fee: "LKR 3,550",
    rating: "4.7",
  },
  {
    id: "DR-MEERA",
    initials: "MS",
    name: "Dr. Meera Subramanian",
    speciality: "General Medicine",
    experience: "10 Years",
    fee: "LKR 2,550",
    rating: "4.9",
  },
];

function MediChannelLogo() {
  return (
    <div className="spec-footer-logo">
      <div className="spec-footer-logo-badge">♥</div>
      <span className="spec-footer-brand-name">MediChannel</span>
    </div>
  );
}

function NotificationIcon({ variant }) {
  const isDelay = variant === "delay";
  return (
    <div className={`notif-icon-box ${isDelay ? "delay" : "booking"}`}>
      {isDelay ? "⏳" : "✔"}
    </div>
  );
}

function NotificationsPopover({
  items,
  onMarkAllRead,
  onSelectItem,
  onClose,
  centerHref = "/portal/feedback",
}) {
  const unreadCount = items.filter((item) => item.unread).length;

  return (
    <div className="notif-card">
      <div className="notif-header">
        <div>
          <h2 className="notif-title">Notifications</h2>
          <p className="notif-sub">{unreadCount} unread hospital alerts</p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            type="button"
            onClick={onMarkAllRead}
            className="notif-mark-btn"
          >
            Mark all read
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="notif-close-btn"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="notif-list">
        {items.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelectItem(item.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                onSelectItem(item.id);
              }
            }}
            className={`notif-item ${item.unread ? "unread" : ""}`}
          >
            <NotificationIcon variant={item.variant || "booking"} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "8px",
                  fontSize: "10px",
                  fontWeight: 700,
                  color: "#94a3b8",
                }}
              >
                <span>{item.category || item.type}</span>
                <span>{item.time}</span>
              </div>
              <h3
                style={{
                  fontSize: "13px",
                  fontWeight: 800,
                  color: "#0f172a",
                  margin: "4px 0",
                }}
              >
                {item.title}
              </h3>
              <p
                style={{
                  fontSize: "12px",
                  color: "#475569",
                  margin: 0,
                  lineHeight: 1.45,
                }}
              >
                {item.message}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="notif-footer">
        <Link
          href={centerHref}
          onClick={onClose}
          className="notif-center-link"
        >
          Open Notification &amp; Feedback Center
        </Link>
      </div>
    </div>
  );
}

export default function SelectSpecialisationDoctorPage() {
  const [selectedDept, setSelectedDept] = useState("All Departments");
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [modalOpen, setModalOpen] = useState(true);
  const [alerts, setAlerts] = useState(INITIAL_ALERTS);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const unreadCount = alerts.filter((a) => a.unread).length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAllRead = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, unread: false })));
  };

  const handleSelectAlert = (id) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, unread: false } : a))
    );
  };

  const filteredDoctors = useMemo(() => {
    if (selectedDept === "All Departments") return SPECIALISTS;
    return SPECIALISTS.filter((doc) => doc.speciality === selectedDept);
  }, [selectedDept]);

  const activeDoctor = useMemo(() => {
    if (!selectedDoctorId) return null;
    return filteredDoctors.find((d) => d.id === selectedDoctorId) || null;
  }, [filteredDoctors, selectedDoctorId]);

  const handleSelectDept = (dept) => {
    setSelectedDept(dept);
    setSelectedDoctorId("");
  };

  const isDoctorSelected = Boolean(activeDoctor);

  return (
    <div className="spec-page">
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

            <div className="notif-wrapper" ref={notifRef}>
              <button
                type="button"
                onClick={() => setIsNotifOpen((prev) => !prev)}
                aria-label="Notifications"
                className="icon-btn"
              >
                🔔
                {unreadCount > 0 && (
                  <span className="notif-badge">{unreadCount}</span>
                )}
              </button>

              {isNotifOpen && (
                <div className="notif-popover-pos">
                  <NotificationsPopover
                    items={alerts}
                    onMarkAllRead={handleMarkAllRead}
                    onSelectItem={handleSelectAlert}
                    onClose={() => setIsNotifOpen(false)}
                    centerHref="/portal/feedback"
                  />
                </div>
              )}
            </div>

            <Link href="/patient/profile" className="portal-pill">
              <span className="portal-avatar">AD</span>
              <span className="portal-tag">Portal</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Channeling Workspace */}
      <main className="spec-main">
        <div className="wizard-wrap">
          {!modalOpen ? (
            <div className="closed-card">
              <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 800 }}>
                Outpatient &amp; Telemedicine Channeling
              </h1>
              <p
                style={{
                  fontSize: "14px",
                  color: "#cbd5e1",
                  margin: "10px 0 20px",
                }}
              >
                Start channeling by selecting a clinical department and
                consultant specialist.
              </p>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="btn-continue"
                style={{ border: "none", cursor: "pointer" }}
              >
                Open Channeling Wizard (Step 1 of 3)
              </button>
            </div>
          ) : (
            <div className="wizard-card">
              {/* Step Header */}
              <div className="wizard-header">
                <div className="wizard-top-row">
                  <div>
                    <div className="wizard-eyebrow">
                      STEP 1 OF 3 • OUTPATIENT &amp; TELEMEDICINE CHANNELING
                    </div>
                    <h1 className="wizard-title">
                      Select Specialisation &amp; Doctor
                    </h1>
                  </div>

                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    aria-label="Close Channeling Wizard"
                    className="wizard-close"
                  >
                    ✕
                  </button>
                </div>

                <div className="step-track">
                  <div className="step-fill" />
                </div>
              </div>

              {/* Wizard Body */}
              <div className="wizard-body">
                {/* 1. Filter by Specialisation */}
                <div>
                  <h2 className="section-label">
                    1. FILTER BY SPECIALISATION
                  </h2>
                  <div className="dept-pills">
                    {SPECIALISATIONS.map((dept) => (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => handleSelectDept(dept)}
                        className={`dept-pill ${
                          selectedDept === dept ? "active" : ""
                        }`}
                      >
                        {dept}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Choose Specialist */}
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                      marginBottom: "12px",
                    }}
                  >
                    <h2 className="section-label" style={{ margin: 0 }}>
                      2. CHOOSE SPECIALIST
                    </h2>
                    {activeDoctor && (
                      <span style={{ fontSize: "12px", color: "#5eead4" }}>
                        Selected:{" "}
                        <strong style={{ color: "#ffffff" }}>
                          {activeDoctor.name}
                        </strong>
                      </span>
                    )}
                  </div>

                  <div className="doctor-list">
                    {filteredDoctors.map((doc) => {
                      const isChosen = activeDoctor?.id === doc.id;
                      return (
                        <div
                          key={doc.id}
                          onClick={() =>
                            setSelectedDoctorId((prev) =>
                              prev === doc.id ? "" : doc.id
                            )
                          }
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedDoctorId((prev) =>
                                prev === doc.id ? "" : doc.id
                              );
                            }
                          }}
                          className={`doctor-card ${
                            isChosen ? "selected" : ""
                          }`}
                        >
                          <div className="doctor-left">
                            <div className="doctor-initials">
                              {doc.initials}
                            </div>
                            <div>
                              <div className="doctor-name">{doc.name}</div>
                              <div className="doctor-meta">
                                {doc.speciality} • {doc.experience}
                              </div>
                            </div>
                          </div>

                          <div className="doctor-right">
                            <div className="doctor-fee">{doc.fee}</div>
                            <div className="doctor-rating">★ {doc.rating}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Continue CTA */}
                <div className="wizard-footer">
                  <div style={{ fontSize: "12px", color: "#cbd5e1" }}>
                    {activeDoctor ? (
                      <span>
                        Ready for{" "}
                        <strong style={{ color: "#ffffff" }}>
                          {activeDoctor.name}
                        </strong>{" "}
                        ({activeDoctor.fee})
                      </span>
                    ) : (
                      <span style={{ color: "#94a3b8" }}>
                        Select a specialist to continue
                      </span>
                    )}
                  </div>

                  <Link
                    href={
                      activeDoctor
                        ? `/patient/appointments/session?doctor=${encodeURIComponent(
                            activeDoctor.id
                          )}`
                        : "/patient/appointments/session"
                    }
                    aria-disabled={!isDoctorSelected}
                    tabIndex={isDoctorSelected ? 0 : -1}
                    onClick={(e) => {
                      if (!isDoctorSelected) e.preventDefault();
                    }}
                    className={`btn-continue ${
                      !isDoctorSelected ? "disabled" : ""
                    }`}
                  >
                    <span>Continue to Sessions</span>
                    <span>›</span>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Dark Footer */}
      <footer className="spec-footer">
        <div className="spec-footer-grid">
          <div>
            <MediChannelLogo />
            <p className="spec-footer-about">
              JCI-accredited multi-specialty tertiary care hospital delivering
              compassionate clinical excellence, real-time outpatient digital
              queues, and secure telemedicine.
            </p>
            <div>
              <span className="spec-footer-badge">
                🛡️ ISO 9001 &amp; JCI Accredited Facility
              </span>
            </div>
          </div>

          <div>
            <h4 className="spec-footer-heading">PATIENT SERVICES</h4>
            <ul className="spec-footer-list">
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
            <h4 className="spec-footer-heading">CENTERS OF EXCELLENCE</h4>
            <ul className="spec-footer-list">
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
            <h4 className="spec-footer-heading">CONTACT &amp; HOURS</h4>
            <div className="spec-footer-contact">
              <p>📍 No. 148, Hospital Avenue, Western Province, Sri Lanka</p>
              <p className="spec-footer-phone">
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

        <div className="spec-footer-bottom-bar">
          <div className="spec-footer-bottom">
            <span>
              © 2026 MediChannel — Lanka Care Hospital. All rights reserved.
            </span>
            <div className="spec-footer-legal">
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
