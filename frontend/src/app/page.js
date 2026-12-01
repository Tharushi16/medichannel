"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import "./home.css";

const SPECIALISATIONS = [
  "All Specialisations",
  "Cardiology",
  "Dermatology",
  "Neurology",
  "Pediatrics",
  "Orthopedics",
  "General Medicine",
];

const STATS = [
  { value: "45+", label: "SLMC Consultants", sub: "Across 8 Specialisations" },
  { value: "< 12m", label: "Avg. Live Queue Wait" },
  { value: "24/7", label: "Emergency & Diagnostics" },
  { value: "4.9 ★", label: "Patient Rating", sub: "12,000+ Verified Visits" },
];

const BULLETINS = [
  {
    tag: "OPD Schedule",
    date: "Nov 18, 2026",
    title: "Extended Evening OPD & Pharmacy Hours",
    description:
      "Outpatient consultation counters and the 24/7 Main Pharmacy will operate with additional express desks from 5:00 PM to 9:30 PM on weekdays.",
  },
  {
    tag: "Health Camp",
    date: "Nov 22, 2026",
    title: "Complimentary Cardiac & Diabetes Screening Camp",
    description:
      "Join our preventive wellness drive this Saturday (8:00 AM - 1:00 PM) at Wing A Atrium. Includes free blood glucose, BP check and ECG...",
  },
];

const DEPARTMENTS = [
  {
    name: "Cardiology",
    specialists: "4 Specialists",
    description:
      "Heart & cardiovascular diagnostics, ECG, echocardiography & preventive care.",
  },
  {
    name: "Dermatology",
    specialists: "3 Specialists",
    description:
      "Clinical & cosmetic skin care, allergy testing and laser therapeutics.",
  },
  {
    name: "Neurology",
    specialists: "3 Specialists",
    description:
      "Brain, spine and nervous system disorders, EEG & stroke rehabilitation.",
  },
  {
    name: "Pediatrics",
    specialists: "5 Specialists",
    description:
      "Comprehensive infant, child & adolescent wellness and immunization.",
  },
  {
    name: "Orthopedics",
    specialists: "4 Specialists",
    description:
      "Joint replacement, sports medicine, fracture care & physiotherapy.",
  },
  {
    name: "General Medicine",
    specialists: "6 Specialists",
    description:
      "Primary care, chronic disease management, health screenings & OPD.",
  },
];

const CONSULTANTS = [
  {
    id: "doc-1",
    initials: "AP",
    avatarVariant: "teal",
    category: "CARDIOLOGY",
    name: "Dr. Ananya Perera",
    qualifications: "MBBS, MD (Cardiology), FRCP (UK)",
    rating: "4.9",
    reviews: 184,
    experience: "14 Years Exp.",
    fee: 3500,
    nextSession: "2026-11-19 - 09:00 AM",
    slotsLeft: "4 slots left",
  },
  {
    id: "doc-2",
    initials: "RS",
    avatarVariant: "slate",
    category: "NEUROLOGY",
    name: "Dr. Rohan Silva",
    qualifications: "MBBS, MD, DM (Neurology)",
    rating: "4.8",
    reviews: 142,
    experience: "11 Years Exp.",
    fee: 3800,
    nextSession: "2026-11-19 - 02:00 PM",
    slotsLeft: "4 slots left",
  },
  {
    id: "doc-3",
    initials: "KJ",
    avatarVariant: "blue",
    category: "DERMATOLOGY",
    name: "Dr. Kavindi Jayawardena",
    qualifications: "MBBS, MD (Dermatology)",
    rating: "4.9",
    reviews: 210,
    experience: "9 Years Exp.",
    fee: 2800,
    nextSession: "2026-11-20 - 10:00 AM",
    slotsLeft: "8 slots left",
  },
];

const INITIAL_NOTIFICATIONS = [
  {
    id: "notif-1",
    category: "BOOKING UPDATE",
    time: "2 mins ago",
    title: "Queue Moving Fast — Dr. Ananya Perera",
    message:
      "Token #09 is currently being served. Your token is #12 (3 patients ahead, ~36 mins wait).",
    type: "info",
    unread: true,
  },
  {
    id: "notif-2",
    category: "DELAY NOTICE",
    time: "1 hour ago",
    title: "Minor Session Delay Notice (10 mins)",
    message:
      "Dr. Rohan Silva's afternoon Neurology clinic on Nov 19 will start at 02:10 PM due to an inpatient round.",
    type: "warning",
    unread: true,
  },
  {
    id: "notif-3",
    category: "BOOKING UPDATE",
    time: "Yesterday",
    title: "Online Consultation Confirmed",
    message:
      "Your ONLINE session with Dr. Kavindi Jayawardena (REF-9012-NC) is confirmed for Nov 20 at 11:00 AM.",
    type: "info",
    unread: false,
  },
];

function MediChannelLogo() {
  return (
    <div className="home-footer-logo">
      <div className="home-footer-logo-badge">♥</div>
      <span className="home-footer-brand-name">MediChannel</span>
    </div>
  );
}

export default function MediChannelHome() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSpeciality, setSelectedSpeciality] =
    useState("All Specialisations");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notifContainerRef = useRef(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(event.target)
      ) {
        setNotificationsOpen(false);
      }
    };

    if (notificationsOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [notificationsOpen]);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })));
  };

  const handleNotificationClick = (id) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: false } : item))
    );
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (selectedSpeciality !== "All Specialisations") {
      params.set("speciality", selectedSpeciality);
    }
    router.push(`/doctors?${params.toString()}`);
  };

  return (
    <div className="home-page">
      {/* Main Navigation Header */}
      <header className="home-header">
        <div className="home-navbar">
          <div className="home-container home-navbar-inner">
            <Link href="/" className="home-brand">
              <div className="home-brand-icon">♥</div>
              <div>
                <span className="home-brand-title">MediChannel</span>
                <span className="home-brand-sub">LANKA CARE HOSPITAL</span>
              </div>
            </Link>

            <nav className="home-nav-links" aria-label="Main navigation">
              <Link href="/" className="home-nav-link active">
                Home
              </Link>
              <Link href="/doctors" className="home-nav-link">
                Find Doctors
              </Link>
              <Link href="/specialisations" className="home-nav-link">
                Specialisations
              </Link>
              <Link href="/sessions" className="home-nav-link">
                Sessions
              </Link>
              <Link href="/notices" className="home-nav-link">
                Notices &amp; Info
              </Link>
            </nav>

            <div className="home-nav-actions">
              <Link
                href="/patient/appointments/book_appointment"
                className="home-book-btn"
              >
                <span>📅 Book Appointment</span>
              </Link>

              {/* Notifications Bell & Popover */}
              <div ref={notifContainerRef} className="home-notif-wrap">
                <button
                  type="button"
                  onClick={() => setNotificationsOpen((prev) => !prev)}
                  aria-label="Notifications"
                  aria-expanded={notificationsOpen}
                  className="home-icon-btn"
                >
                  🔔
                  {unreadCount > 0 && (
                    <span className="home-badge-count">{unreadCount}</span>
                  )}
                </button>

                {notificationsOpen && (
                  <div
                    role="dialog"
                    aria-label="Notifications"
                    className="home-notif-popover"
                  >
                    <div className="home-notif-header">
                      <div>
                        <h3
                          style={{
                            margin: 0,
                            fontSize: "14px",
                            fontWeight: 800,
                            color: "#0f172a",
                          }}
                        >
                          Notifications
                        </h3>
                        <p
                          style={{
                            margin: "2px 0 0",
                            fontSize: "11px",
                            color: "#64748b",
                          }}
                        >
                          {unreadCount} unread hospital alerts
                        </p>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          style={{
                            background: "none",
                            border: "none",
                            fontSize: "12px",
                            fontWeight: 600,
                            color: "#0f766e",
                            cursor: "pointer",
                          }}
                        >
                          Mark all read
                        </button>
                        <button
                          type="button"
                          onClick={() => setNotificationsOpen(false)}
                          aria-label="Close notifications"
                          style={{
                            background: "none",
                            border: "none",
                            color: "#94a3b8",
                            cursor: "pointer",
                            padding: "4px",
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    <div className="home-notif-list">
                      {notifications.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => handleNotificationClick(item.id)}
                          className={`home-notif-item ${
                            item.unread ? "unread" : ""
                          }`}
                        >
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
                            <span>{item.category}</span>
                            <span>{item.time}</span>
                          </div>
                          <p
                            style={{
                              margin: "4px 0",
                              fontSize: "13px",
                              fontWeight: 700,
                              color: "#0f172a",
                            }}
                          >
                            {item.title}
                          </p>
                          <p
                            style={{
                              margin: 0,
                              fontSize: "12px",
                              color: "#475569",
                              lineHeight: 1.45,
                            }}
                          >
                            {item.message}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="home-notif-footer">
                      <Link
                        href="/patient/notifications"
                        onClick={() => setNotificationsOpen(false)}
                        className="home-notif-footer-link"
                      >
                        Open Notification &amp; Feedback Center
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <Link href="/patient/dashboard" className="home-portal-pill">
                <span className="home-portal-avatar">AD</span>
                <span className="home-portal-chip">Portal</span>
              </Link>

              <Link
                href="/patient/login"
                aria-label="Patient Login"
                title="Patient Login"
                className="home-login-link"
              >
                →
              </Link>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
                className="home-mobile-btn"
              >
                {mobileMenuOpen ? "✕" : "☰"}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="home-mobile-drawer">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="home-mobile-link active"
              >
                Home
              </Link>
              <Link
                href="/doctors"
                onClick={() => setMobileMenuOpen(false)}
                className="home-mobile-link"
              >
                Find Doctors
              </Link>
              <Link
                href="/specialisations"
                onClick={() => setMobileMenuOpen(false)}
                className="home-mobile-link"
              >
                Specialisations
              </Link>
              <Link
                href="/sessions"
                onClick={() => setMobileMenuOpen(false)}
                className="home-mobile-link"
              >
                Sessions
              </Link>
              <Link
                href="/notices"
                onClick={() => setMobileMenuOpen(false)}
                className="home-mobile-link"
              >
                Notices &amp; Info
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="home-hero">
        <div className="home-hero-grid">
          <div className="home-hero-left">
            <h1 className="home-hero-title">
              Modern Healthcare Built Around{" "}
              <span>Your Time &amp; Wellbeing.</span>
            </h1>

            <p className="home-hero-desc">
              Book in person or online specialist consultations in seconds, track
              live outpatient queue tokens in real time and access digital
              prescriptions from anywhere.
            </p>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="home-search-form">
              <div className="home-search-input-box">
                <span style={{ color: "#94a3b8", marginRight: "10px" }}>🔍</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Doctor name or symptom..."
                  className="home-search-input"
                />
              </div>

              <div className="home-select-box">
                <select
                  value={selectedSpeciality}
                  onChange={(e) => setSelectedSpeciality(e.target.value)}
                  className="home-select"
                >
                  {SPECIALISATIONS.map((spec) => (
                    <option key={spec} value={spec}>
                      {spec}
                    </option>
                  ))}
                </select>
              </div>

              <button type="submit" className="home-search-btn">
                <span>🔍 Search</span>
              </button>
            </form>

            {/* Stats Grid */}
            <div className="home-stats-grid">
              {STATS.map((st, idx) => (
                <div key={idx} className="home-stat-card">
                  <div className="home-stat-value">{st.value}</div>
                  <div className="home-stat-label">{st.label}</div>
                  {st.sub && <div className="home-stat-sub">{st.sub}</div>}
                </div>
              ))}
            </div>
          </div>

          <div className="home-hero-right">
            <div className="home-panel">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "16px",
                }}
              >
                <span
                  style={{
                    color: "#2dd4bf",
                    fontSize: "12px",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  HOSPITAL ANNOUNCEMENTS
                </span>
                <Link
                  href="/notices"
                  style={{
                    fontSize: "12px",
                    color: "#cbd5e1",
                    textDecoration: "underline",
                  }}
                >
                  View all notices
                </Link>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "14px" }}
              >
                {BULLETINS.map((item, idx) => (
                  <div key={idx} className="home-bulletin-card">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        marginBottom: "8px",
                      }}
                    >
                      <span
                        style={{
                          backgroundColor: "rgba(19, 78, 74, 0.7)",
                          color: "#5eead4",
                          fontSize: "11px",
                          fontWeight: 600,
                          padding: "2px 10px",
                          borderRadius: "6px",
                        }}
                      >
                        {item.tag}
                      </span>
                      <span style={{ fontSize: "11px", color: "#94a3b8" }}>
                        {item.date}
                      </span>
                    </div>
                    <h2
                      style={{
                        margin: 0,
                        fontSize: "14px",
                        fontWeight: 700,
                        color: "#ffffff",
                      }}
                    >
                      {item.title}
                    </h2>
                    <p
                      style={{
                        margin: "6px 0 0",
                        fontSize: "12px",
                        color: "#cbd5e1",
                        lineHeight: 1.5,
                      }}
                    >
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>

              {/* Quick Booking Mode Cards */}
              <div className="home-quick-grid">
                <Link
                  href="/patient/appointments/book_appointment"
                  className="home-quick-opd"
                >
                  <div style={{ fontSize: "20px", marginBottom: "10px" }}>🏥</div>
                  <div>
                    <div style={{ fontSize: "14px", fontWeight: 700 }}>
                      Hospital Visit
                    </div>
                    <div
                      style={{
                        fontSize: "11px",
                        color: "rgba(240, 253, 250, 0.9)",
                        marginTop: "2px",
                      }}
                    >
                      Book OPD Token
                    </div>
                  </div>
                </Link>

                <Link
                  href="/patient/appointments/book_appointment"
                  className="home-quick-online"
                >
                  <div style={{ fontSize: "20px", marginBottom: "10px" }}>📹</div>
                  <div>
                    <div style={{ fontSize: "14px", fontWeight: 700 }}>
                      Online Consult
                    </div>
                    <div
                      style={{
                        fontSize: "11px",
                        color: "rgba(240, 249, 255, 0.9)",
                        marginTop: "2px",
                      }}
                    >
                      Secure Video &amp; Chat
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clinical Departments Section */}
      <section className="home-section">
        <div className="home-section-head">
          <div>
            <span className="home-eyebrow">CLINICAL DEPARTMENTS</span>
            <h2 className="home-section-title">
              Medical Specialisations &amp; Clinics
            </h2>
          </div>
          <Link
            href="/specialisations"
            style={{
              fontSize: "14px",
              fontWeight: 600,
              color: "#2dd4bf",
              textDecoration: "none",
            }}
          >
            Explore all departments →
          </Link>
        </div>

        <div className="home-three-grid">
          {DEPARTMENTS.map((dept, idx) => (
            <div key={idx} className="home-dept-card">
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "12px",
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>
                    {dept.name}
                  </h3>
                  <span className="home-dept-badge">{dept.specialists}</span>
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: "12px",
                    color: "#cbd5e1",
                    lineHeight: 1.5,
                  }}
                >
                  {dept.description}
                </p>
              </div>

              <div className="home-dept-footer">
                <Link
                  href={`/doctors?speciality=${encodeURIComponent(dept.name)}`}
                  style={{
                    fontWeight: 600,
                    color: "#2dd4bf",
                    textDecoration: "none",
                  }}
                >
                  View Doctors &amp; Sessions
                </Link>
                <span>→</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Top Rated Consultants Section */}
      <section className="home-consultants-band">
        <div className="home-container">
          <div className="home-section-head">
            <div>
              <span className="home-eyebrow">TOP RATED CONSULTANTS</span>
              <h2 className="home-section-title">Available Specialists</h2>
            </div>
            <Link
              href="/doctors"
              style={{
                fontSize: "14px",
                fontWeight: 600,
                color: "#2dd4bf",
                textDecoration: "none",
              }}
            >
              View full doctor directory →
            </Link>
          </div>

          <div className="home-three-grid">
            {CONSULTANTS.map((doc) => (
              <div key={doc.id} className="home-doc-card">
                <div>
                  <div
                    style={{
                      fontSize: "10px",
                      fontWeight: 800,
                      color: "#2dd4bf",
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      marginBottom: "8px",
                    }}
                  >
                    {doc.category}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "14px",
                    }}
                  >
                    <div className={`home-doc-avatar ${doc.avatarVariant}`}>
                      {doc.initials}
                    </div>
                    <div>
                      <h3
                        style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}
                      >
                        {doc.name}
                      </h3>
                      <p
                        style={{
                          margin: "2px 0 0",
                          fontSize: "12px",
                          color: "#94a3b8",
                        }}
                      >
                        {doc.qualifications}
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: "8px",
                      marginTop: "14px",
                      fontSize: "12px",
                    }}
                  >
                    <span style={{ color: "#fbbf24", fontWeight: 700 }}>
                      ★ {doc.rating}{" "}
                      <span style={{ color: "#94a3b8", fontWeight: 400 }}>
                        ({doc.reviews})
                      </span>
                    </span>
                    <span style={{ color: "#475569" }}>•</span>
                    <span style={{ color: "#cbd5e1" }}>{doc.experience}</span>
                  </div>

                  <div className="home-doc-fee-box">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontSize: "12px",
                      }}
                    >
                      <span style={{ color: "#94a3b8" }}>
                        Total Consultation Fee
                      </span>
                      <span style={{ fontWeight: 800, color: "#2dd4bf" }}>
                        LKR {doc.fee.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="home-doc-session-box">
                    <div
                      style={{
                        fontSize: "11px",
                        color: "#5eead4",
                        fontWeight: 600,
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                    >
                      NEXT AVAILABLE SESSION
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginTop: "4px",
                      }}
                    >
                      <span style={{ fontSize: "12px", fontWeight: 700 }}>
                        {doc.nextSession}
                      </span>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          color: "#34d399",
                          backgroundColor: "rgba(6, 78, 59, 0.6)",
                          padding: "2px 8px",
                          borderRadius: "6px",
                        }}
                      >
                        {doc.slotsLeft}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="home-doc-actions">
                  <Link href={`/doctors/${doc.id}`} className="home-btn-profile">
                    View Profile
                  </Link>
                  <Link
                    href={`/book?doctorId=${doc.id}`}
                    className="home-btn-book"
                  >
                    Book Session
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dark Footer */}
      <footer className="home-footer">
        <div className="home-footer-grid">
          <div>
            <MediChannelLogo />
            <p className="home-footer-about">
              JCI-accredited multi-specialty tertiary care hospital delivering
              compassionate clinical excellence, real-time outpatient digital
              queues, and secure telemedicine.
            </p>
            <div>
              <span className="home-footer-badge">
                🛡️ ISO 9001 &amp; JCI Accredited Facility
              </span>
            </div>
          </div>

          <div>
            <h4 className="home-footer-heading">PATIENT SERVICES</h4>
            <ul className="home-footer-list">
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
            <h4 className="home-footer-heading">CENTERS OF EXCELLENCE</h4>
            <ul className="home-footer-list">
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
            <h4 className="home-footer-heading">CONTACT &amp; HOURS</h4>
            <div className="home-footer-contact">
              <p>📍 No. 148, Hospital Avenue, Western Province, Sri Lanka</p>
              <p className="home-footer-phone">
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

        <div className="home-footer-bottom-bar">
          <div className="home-footer-bottom">
            <span>
              © 2026 MediChannel — Lanka Care Hospital. All rights reserved.
            </span>
            <div className="home-footer-legal">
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