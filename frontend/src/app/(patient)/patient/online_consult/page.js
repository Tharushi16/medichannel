"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import "./online_consult.css";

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

const CONSULT_SESSIONS = [
  {
    id: "REF-9012-NC",
    label: "2026-11-20 — Dr. Kavindi Jayawardena (Confirmed)",
    doctorName: "Dr. Kavindi Jayawardena",
    initials: "KJ",
    speciality: "Dermatology",
    credentials: "MBBS, MD (Dermatology)",
    department: "Dermatology Department",
    refCode: "REF-9012-NC",
    dateStr: "2026-11-20",
    diagnosis: "Mild Contact Dermatitis & Epidermal Barrier Dryness",
    clinicalNotes:
      "Visual tele-dermatoscopy confirms resolving erythema on bilateral forearms and wrists. No signs of secondary bacterial infection. Continue gentle fragrance-free cleansing and barrier repair therapy.",
    followUp: "Review in 2 weeks or sooner if pruritus worsens.",
    medications: [
      {
        medication: "Ceramide + Hyaluronic Barrier Cream",
        dosage: "Apply generously",
        frequency: "Twice daily after wash",
        duration: "14 Days",
      },
      {
        medication: "Hydrocortisone 1% Topical Cream",
        dosage: "Thin layer on red patches",
        frequency: "Once at night",
        duration: "5 Days",
      },
      {
        medication: "Cetirizine Dihydrochloride",
        dosage: "10mg Tablet",
        frequency: "Once at bedtime (if itchy)",
        duration: "7 Days",
      },
    ],
    initialMessages: [
      {
        id: "msg-1",
        sender: "doctor",
        text: "Good morning Kasun! Welcome to the MediChannel encrypted telemedicine room. I have reviewed your previous dermatology notes.",
        time: "10:58 AM",
        status: "",
      },
      {
        id: "msg-2",
        sender: "patient",
        text: "Good morning Dr. Kavindi! Thank you. The redness has reduced significantly, though there is mild dryness around my wrists.",
        time: "10:59 AM",
        status: "Read",
      },
      {
        id: "msg-3",
        sender: "doctor",
        text: "That is encouraging progress. Could you confirm if you are still applying the ceramide barrier cream twice daily?",
        time: "11:00 AM",
        status: "",
      },
    ],
  },
];

function MediChannelLogo({ compact = false, darkText = false }) {
  return (
    <div className="brand-logo">
      <div className={`brand-icon ${compact ? "compact" : ""}`}>
        <svg
          width={compact ? "20" : "24"}
          height={compact ? "20" : "24"}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 20.25s-7.5-4.78-9.75-10.12C.55 6.18 3.25 2.75 7.1 2.75c2.15 0 3.9 1.05 4.9 2.55 1-1.5 2.75-2.55 4.9-2.55 3.85 0 6.55 3.43 4.85 7.38C19.5 15.47 12 20.25 12 20.25z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7.5 11.75h2.2l1.1-2.2 1.6 4.4 1.2-2.2h2.2"
          />
        </svg>
      </div>
      <div>
        <span
          className={`brand-title ${darkText ? "dark" : ""} ${
            compact ? "compact" : ""
          }`}
        >
          MediChannel
        </span>
        <span className="brand-sub">LANKA CARE HOSPITAL</span>
      </div>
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

export default function OnlineConsultationRoom() {
  const activeSession = CONSULT_SESSIONS[0];
  const [selectedSessionId, setSelectedSessionId] = useState(activeSession.id);
  const [messages, setMessages] = useState(activeSession.initialMessages);
  const [draftMessage, setDraftMessage] = useState("");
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

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!draftMessage.trim()) return;

    const formattedTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        sender: "patient",
        text: draftMessage.trim(),
        time: formattedTime,
        status: "Sent",
      },
    ]);
    setDraftMessage("");
  };

  const handlePrintSummary = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="consult-page">
      {/* Top Navbar */}
      <header className="top-nav no-print">
        <div className="container-box top-nav-inner">
          <Link href="/" style={{ textDecoration: "none" }}>
            <MediChannelLogo compact darkText />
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
              Book Appointment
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

      {/* Main Content */}
      <main className="consult-main">
        <div className="container-box consult-stack">
          {/* Header Banner */}
          <div className="dark-panel banner-card no-print">
            <div className="banner-left">
              <Link
                href="/portal/appointments"
                aria-label="Back to Appointments"
                className="back-btn"
              >
                ‹
              </Link>
              <div>
                <div className="status-row">
                  <span className="live-dot-text">
                    <span className="live-dot" />
                    Connected • End-to-End Encrypted
                  </span>
                  <span style={{ color: "#64748b" }}>|</span>
                  <span style={{ color: "#cbd5e1" }}>
                    Ref: {activeSession.refCode}
                  </span>
                </div>
                <h1 className="banner-title">
                  Online Consultation with {activeSession.doctorName} (
                  {activeSession.speciality})
                </h1>
              </div>
            </div>

            <div className="banner-controls">
              <select
                value={selectedSessionId}
                onChange={(e) => setSelectedSessionId(e.target.value)}
                className="session-select"
              >
                {CONSULT_SESSIONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handlePrintSummary}
                className="btn-print"
              >
                <span>🖨️</span>
                <span>Print Summary</span>
              </button>
            </div>
          </div>

          {/* Two-Column Workspace */}
          <div className="workspace-grid">
            {/* Left Column: Chat */}
            <div className="chat-col dark-panel chat-card no-print">
              <div className="chat-header">
                <div className="doc-avatar">{activeSession.initials}</div>
                <div>
                  <h2 style={{ margin: 0, fontSize: "14px", fontWeight: 800 }}>
                    {activeSession.doctorName}
                  </h2>
                  <div
                    style={{
                      fontSize: "11px",
                      fontWeight: 600,
                      color: "#34d399",
                      marginTop: "2px",
                    }}
                  >
                    ✓ Verified Clinician • Online
                  </div>
                </div>
              </div>

              <div className="enc-banner">
                🔒 Messages &amp; clinical attachments are encrypted with TLS 1.3
              </div>

              <div className="chat-messages">
                {messages.map((msg) => {
                  const isPatient = msg.sender === "patient";
                  return (
                    <div
                      key={msg.id}
                      className={`msg-row ${isPatient ? "patient" : "doctor"}`}
                    >
                      <div
                        className={`msg-bubble ${
                          isPatient ? "patient" : "doctor"
                        }`}
                      >
                        {msg.text}
                      </div>
                      <div className="msg-meta">
                        <span>{msg.time}</span>
                        {msg.status && (
                          <>
                            <span>•</span>
                            <span style={{ color: "#5eead4", fontWeight: 600 }}>
                              {msg.status}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSendMessage} className="chat-form">
                <input
                  type="text"
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                  placeholder="Type your message to the doctor..."
                  className="chat-input"
                />
                <button
                  type="submit"
                  aria-label="Send Message"
                  className="chat-send-btn"
                >
                  ➤
                </button>
              </form>
            </div>

            {/* Right Column: Summary & E-Prescription */}
            <div className="summary-col dark-panel summary-card">
              <div className="summary-top">
                <div>
                  <MediChannelLogo />
                  <p
                    style={{
                      fontSize: "12px",
                      color: "#cbd5e1",
                      margin: "8px 0 0",
                    }}
                  >
                    Digital Consultation Summary &amp; E-Prescription
                  </p>
                </div>

                <div style={{ fontSize: "12px" }}>
                  <div style={{ fontWeight: 700 }}>
                    Ref: {activeSession.refCode}
                  </div>
                  <div style={{ color: "#94a3b8", marginTop: "2px" }}>
                    Date: {activeSession.dateStr}
                  </div>
                </div>
              </div>

              <div className="info-grid">
                <div>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "#2dd4bf",
                    }}
                  >
                    PATIENT DETAILS
                  </span>
                  <div
                    style={{ fontWeight: 700, fontSize: "14px", marginTop: "4px" }}
                  >
                    Asha Dissanayake
                  </div>
                  <div style={{ color: "#cbd5e1", marginTop: "2px" }}>
                    ID: PAT-9042 • Blood Group: O+
                  </div>
                  <div style={{ color: "#cbd5e1", marginTop: "2px" }}>
                    Phone: +94 77 452 8910
                  </div>
                </div>

                <div>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "#2dd4bf",
                    }}
                  >
                    ATTENDING CONSULTANT
                  </span>
                  <div
                    style={{ fontWeight: 700, fontSize: "14px", marginTop: "4px" }}
                  >
                    {activeSession.doctorName}
                  </div>
                  <div style={{ color: "#cbd5e1", marginTop: "2px" }}>
                    {activeSession.credentials}
                  </div>
                  <div style={{ color: "#cbd5e1", marginTop: "2px" }}>
                    {activeSession.department}
                  </div>
                </div>
              </div>

              <div>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    color: "#94a3b8",
                    display: "block",
                    marginBottom: "4px",
                  }}
                >
                  PRIMARY DIAGNOSIS
                </span>
                <div style={{ fontSize: "15px", fontWeight: 800 }}>
                  {activeSession.diagnosis}
                </div>
              </div>

              <div>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    color: "#94a3b8",
                    display: "block",
                    marginBottom: "6px",
                  }}
                >
                  CLINICAL NOTES &amp; ADVICE
                </span>
                <div className="notes-box">{activeSession.clinicalNotes}</div>
              </div>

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
                  <h3
                    style={{
                      margin: 0,
                      fontSize: "12px",
                      fontWeight: 800,
                      color: "#e2e8f0",
                    }}
                  >
                    📋 PRESCRIBED MEDICATIONS (RX)
                  </h3>
                  <span className="rx-badge">✓ Digitally Signed</span>
                </div>

                <div className="table-wrap">
                  <table className="rx-table">
                    <thead>
                      <tr>
                        <th>MEDICATION</th>
                        <th>DOSAGE</th>
                        <th>FREQUENCY</th>
                        <th>DURATION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeSession.medications.map((rx, idx) => (
                        <tr key={idx}>
                          <td style={{ fontWeight: 700 }}>{rx.medication}</td>
                          <td style={{ color: "#cbd5e1" }}>{rx.dosage}</td>
                          <td style={{ color: "#cbd5e1" }}>{rx.frequency}</td>
                          <td
                            style={{
                              fontWeight: 600,
                              color: "#5eead4",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {rx.duration}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="summary-footer">
                <p style={{ margin: 0, fontSize: "12px", color: "#cbd5e1" }}>
                  <strong>Follow-up Plan:</strong> {activeSession.followUp}
                </p>

                <button
                  type="button"
                  onClick={handlePrintSummary}
                  className="btn-print no-print"
                >
                  <span>🖨️</span>
                  <span>Print Consultation Summary</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="site-footer no-print">
        <div className="container-box footer-grid">
          <div>
            <div style={{ marginBottom: "12px" }}>
              <MediChannelLogo compact />
            </div>
            <p style={{ color: "#94a3b8", lineHeight: 1.6, margin: 0 }}>
              JCI-accredited multi-specialty tertiary care hospital delivering
              compassionate clinical excellence, real-time outpatient digital
              queues, and secure telemedicine.
            </p>
          </div>

          <div>
            <h4
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: "#ffffff",
                marginTop: 0,
                marginBottom: "12px",
              }}
            >
              PATIENT SERVICES
            </h4>
            <ul className="footer-list">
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
            <h4
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: "#ffffff",
                marginTop: 0,
                marginBottom: "12px",
              }}
            >
              CENTERS OF EXCELLENCE
            </h4>
            <ul className="footer-list">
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
            </ul>
          </div>

          <div>
            <h4
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: "#ffffff",
                marginTop: 0,
                marginBottom: "12px",
              }}
            >
              CONTACT &amp; HOURS
            </h4>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                color: "#94a3b8",
              }}
            >
              <p style={{ margin: 0 }}>
                📍 No. 148, Hospital Avenue, Western Province, Sri Lanka
              </p>
              <p style={{ margin: 0, color: "#2dd4bf", fontWeight: 600 }}>
                📞 General: +94 11 269 1100 | Emergency: 1990
              </p>
              <p style={{ margin: 0 }}>✉️ care@medichannel.lk</p>
              <p style={{ margin: 0 }}>
                🕒 OPD Clinics: 07:30 AM – 09:30 PM (Emergency 24/7)
              </p>
            </div>
          </div>
        </div>

        <div className="container-box footer-bottom">
          <span>© 2026 MediChannel — Lanka Care Hospital. All rights reserved.</span>
          <div style={{ display: "flex", gap: "16px", color: "#94a3b8" }}>
            <Link href="/privacy" style={{ color: "inherit", textDecoration: "none" }}>
              Privacy Policy
            </Link>
            <Link href="/terms" style={{ color: "inherit", textDecoration: "none" }}>
              Terms of Care
            </Link>
            <Link
              href="/telemedicine"
              style={{ color: "inherit", textDecoration: "none" }}
            >
              Telemedicine Guidelines
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}