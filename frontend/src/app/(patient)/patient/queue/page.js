"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import "./queue.css";

const PORTAL_TABS = [  { label: "Overview", href: "/patient/overview" },  {    label: "Appointments & History (4)",    href: "/patient/appointments/appointments_history",  },  { label: "Live Queue Tracker", href: "/patient/queue" },  { label: "My Profile", href: "/patient/profile" },  { label: "Feedback & Alerts", href: "/patient/feedback" },];

const INITIAL_SERVING = 9;
const YOUR_TOKEN = 12;
const AVG_MINS_PER_PATIENT = 12;
const WS_URL = process.env.NEXT_PUBLIC_QUEUE_WS_URL || "";

function formatToken(num) {
  return `#${String(num).padStart(2, "0")}`;
}

function formatEstimatedSlot(waitMinutes) {
  const target = new Date(Date.now() + waitMinutes * 60 * 1000);
  return target.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatTimeStamp(date = new Date()) {
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function MediChannelLogo() {
  return (
    <div className="queue-footer-logo">
      <div className="queue-footer-logo-badge">♥</div>
      <span className="queue-footer-brand-name">MediChannel</span>
    </div>
  );
}

export default function LiveQueueTrackerPage() {
  const [servingNumber, setServingNumber] = useState(INITIAL_SERVING);
  const [wsConnected, setWsConnected] = useState(true);
  const [wsMode, setWsMode] = useState(
    WS_URL ? "live-socket" : "simulated-stream"
  );
  const [autoStream, setAutoStream] = useState(false);
  const [lastSync, setLastSync] = useState("Just now");

  const socketRef = useRef(null);

  const patientsAhead = Math.max(0, YOUR_TOKEN - servingNumber);
  const estWaitingMins = patientsAhead * AVG_MINS_PER_PATIENT;
  const isYourTurn = servingNumber >= YOUR_TOKEN;
  const progressPercent = Math.min(
    100,
    Math.round((servingNumber / YOUR_TOKEN) * 100)
  );

  const advanceQueue = useCallback(() => {
    setServingNumber((prev) =>
      prev >= YOUR_TOKEN ? INITIAL_SERVING : prev + 1
    );
    setLastSync(formatTimeStamp());
  }, []);

  const resetQueue = () => {
    setServingNumber(INITIAL_SERVING);
    setLastSync(formatTimeStamp());
  };

  useEffect(() => {
    if (!wsConnected || !WS_URL) {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      return;
    }

    setWsMode("live-socket");
    const ws = new WebSocket(WS_URL);
    socketRef.current = ws;

    ws.onopen = () => {
      setLastSync(formatTimeStamp());
    };

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (typeof payload.servingNumber === "number") {
          setServingNumber(payload.servingNumber);
          setLastSync(formatTimeStamp());
        }
      } catch {
        const parsed = Number(event.data);
        if (!Number.isNaN(parsed)) {
          setServingNumber(parsed);
          setLastSync(formatTimeStamp());
        }
      }
    };

    ws.onclose = () => {
      setWsMode("simulated-stream");
    };

    return () => {
      ws.close();
    };
  }, [wsConnected]);

  useEffect(() => {
    if (!wsConnected || !autoStream) return;
    const timer = setInterval(() => {
      advanceQueue();
    }, 4000);
    return () => clearInterval(timer);
  }, [wsConnected, autoStream, advanceQueue]);

  return (
    <div className="queue-page">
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
              <span className="brand-sub">Lanka Care Hospital</span>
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
              Book Appointment
            </Link>

            <Link
              href="/portal/feedback"
              aria-label="Notifications"
              className="bell-link"
            >
              🔔
              <span className="bell-badge">2</span>
            </Link>

            <Link href="/portal" className="portal-pill">
              <span className="portal-avatar">AD</span>
              <span className="portal-tag">Portal</span>
            </Link>

            <button
              type="button"
              aria-label="Sign Out"
              className="signout-btn"
            >
              ⎋
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="queue-main">
        <div className="container-box queue-stack">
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
              const isCurrent = tab.label === "Live Queue Tracker";
              return (
                <Link
                  key={tab.label}
                  href={tab.href}
                  className={`tab-link ${isCurrent ? "active" : ""}`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>

          {/* WebSocket Connection & Simulation Control Bar */}
          <div className="ws-bar">
            <div className="ws-status-group">
              <span
                className={`ws-pill ${wsConnected ? "connected" : ""}`}
              >
                <span
                  className={`ws-dot ${wsConnected ? "active" : ""}`}
                />
                {wsConnected
                  ? wsMode === "live-socket"
                    ? "Live WebSocket Connected"
                    : "WebSocket Stream Ready (Simulated)"
                  : "WebSocket Disconnected"}
              </span>

              <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                Last sync: {lastSync}
              </span>
            </div>

            <div className="ws-controls">
              <button
                type="button"
                onClick={() => {
                  setWsConnected((prev) => {
                    const next = !prev;
                    if (!next) setAutoStream(false);
                    return next;
                  });
                }}
                className="ws-btn"
              >
                {wsConnected ? "Disconnect WS" : "Connect WS"}
              </button>

              <button
                type="button"
                disabled={!wsConnected}
                onClick={() => setAutoStream((prev) => !prev)}
                className={`ws-btn ${autoStream ? "auto-active" : ""}`}
              >
                {autoStream ? "Pause Auto-Stream" : "Enable Auto-Stream"}
              </button>

              <button type="button" onClick={resetQueue} className="ws-btn">
                Reset
              </button>

              <button
                type="button"
                onClick={advanceQueue}
                className="ws-btn-primary"
              >
                <span>↻</span>
                <span>Simulate Next Patient</span>
              </button>
            </div>
          </div>

          {/* Live Outpatient Queue Monitor Card */}
          <div className="monitor-card">
            <div className="monitor-header">
              <div>
                <div className="monitor-eyebrow">
                  LIVE OUTPATIENT QUEUE MONITOR
                </div>
                <h1 className="monitor-title">
                  Dr. Ananya Perera — Cardiology
                </h1>
                <p className="monitor-sub">
                  Suite 204, Wing A • Session: 2026-11-19 (09:00 AM - 12:00 PM)
                </p>
              </div>

              <span className="ref-pill">Ref: REF-8841-NC</span>
            </div>

            {isYourTurn && (
              <div className="turn-alert">
                Your token ({formatToken(YOUR_TOKEN)}) is now being called.
                Please proceed to Suite 204, Wing A.
              </div>
            )}

            {/* 4 Queue Status Tiles */}
            <div className="tiles-grid">
              <div className="stat-tile">
                <div className="stat-label">CURRENT SERVING NUMBER</div>
                <div className="stat-value">{formatToken(servingNumber)}</div>
                <div className="stat-foot">Inside Consultation Room</div>
              </div>

              <div className="stat-tile your-turn">
                <div className="stat-label green">YOUR APPOINTMENT NUMBER</div>
                <div className="stat-value">{formatToken(YOUR_TOKEN)}</div>
                <div className="stat-foot green">
                  {isYourTurn ? "Now Serving" : "Active Token"}
                </div>
              </div>

              <div className="stat-tile">
                <div className="stat-label amber">PATIENTS AHEAD</div>
                <div className="stat-value">{patientsAhead}</div>
                <div className="stat-foot">
                  {patientsAhead === 0 ? "You are next" : "Before your turn"}
                </div>
              </div>

              <div className="stat-tile">
                <div className="stat-label rose">EST. WAITING TIME</div>
                <div className="stat-value">
                  {estWaitingMins}
                  <span
                    style={{
                      fontSize: "20px",
                      fontWeight: 700,
                      color: "#cbd5e1",
                      marginLeft: "2px",
                    }}
                  >
                    m
                  </span>
                </div>
                <div className="stat-foot">
                  Est. Slot: {formatEstimatedSlot(estWaitingMins)}
                </div>
              </div>
            </div>

            {/* Queue Progress Bar */}
            <div className="progress-box">
              <div className="progress-header">
                <span style={{ color: "#e2e8f0" }}>
                  Queue Progress to Token {formatToken(YOUR_TOKEN)}
                </span>
                <span style={{ color: "#34d399", fontWeight: 700 }}>
                  {progressPercent}%
                </span>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Dark Footer */}
      <footer className="queue-footer">
        <div className="queue-footer-grid">
          <div>
            <MediChannelLogo />
            <p className="queue-footer-about">
              JCI-accredited multi-specialty tertiary care hospital delivering
              compassionate clinical excellence, real-time outpatient digital
              queues, and secure telemedicine.
            </p>
            <div>
              <span className="queue-footer-badge">
                🛡️ ISO 9001 &amp; JCI Accredited Facility
              </span>
            </div>
          </div>

          <div>
            <h4 className="queue-footer-heading">PATIENT SERVICES</h4>
            <ul className="queue-footer-list">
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
            <h4 className="queue-footer-heading">CENTERS OF EXCELLENCE</h4>
            <ul className="queue-footer-list">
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
            <h4 className="queue-footer-heading">CONTACT &amp; HOURS</h4>
            <div className="queue-footer-contact">
              <p>📍 No. 148, Hospital Avenue, Western Province, Sri Lanka</p>
              <p className="queue-footer-phone">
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

        <div className="queue-footer-bottom-bar">
          <div className="queue-footer-bottom">
            <span>
              © 2026 MediChannel — Lanka Care Hospital. All rights reserved.
            </span>
            <div className="queue-footer-legal">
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