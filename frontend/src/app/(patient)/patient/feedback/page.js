"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import "./feedback.css";

const COMPLETED_VISITS = [
  {
    id: "REF-6923-NC",
    label: "2026-10-24 — Dr. Tharindu Wickramasinghe (REF-6923-NC)",
    doctor: "Dr. Tharindu Wickramasinghe",
  },
  {
    id: "REF-6104-NC",
    label: "2026-11-05 — Dr. Meera Subramanian (REF-6104-NC)",
    doctor: "Dr. Meera Subramanian",
  },
];

const INITIAL_FEEDBACKS = [
  {
    id: "FB-1",
    doctor: "Dr. Meera Subramanian",
    timestamp: "(2026-11-05 06:15 PM)",
    rating: 5,
    status: "Status: Published",
    comment:
      "Dr. Meera was very thorough, explained all lab markers clearly, and sent the prescription right away.",
  },
];

const INITIAL_ALERTS = [
  {
    id: "ALT-1",
    type: "BOOKING ALERT",
    category: "BOOKING UPDATE",
    icon: "✔",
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
    icon: "⏳",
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
    icon: "✔",
    title: "Online Consultation Confirmed",
    time: "Yesterday",
    message:
      "Your ONLINE session with Dr. Kavindi Jayawardena (REF-9012-NC) is confirmed for Nov 20 at 11:00 AM.",
    unread: false,
    variant: "info",
  },
];

const PORTAL_TABS = [
  { label: "Overview", href: "/patient/overview" },
  { label: "Appointments & History (4)", href: "/patient/appointments/appointments_history" },
  { label: "Live Queue Tracker", href: "/patient/queue" },
  { label: "My Profile", href: "/patient/profile" },
  { label: "Feedback & Alerts", href: "/patient/feedback" },
];

function MediChannelLogo() {
  return (
    <div className="fb-footer-logo">
      <div className="fb-footer-logo-badge">♥</div>
      <span className="fb-footer-brand-name">MediChannel</span>
    </div>
  );
}

export function NotificationsPopover({
  items,
  onMarkAllRead,
  onSelectItem,
  onClose,
  centerHref = "/portal/feedback",
}) {
  const unreadCount = items.filter((item) => item.unread).length;

  return (
    <div className="fb-popover">
      <div className="fb-popover-head">
        <div>
          <h2>Notifications</h2>
          <p>{unreadCount} unread hospital alerts</p>
        </div>

        <div className="fb-popover-actions">
          <button type="button" className="fb-link-btn" onClick={onMarkAllRead}>
            Mark all read
          </button>
          <button
            type="button"
            className="fb-close-btn"
            aria-label="Close notifications"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
      </div>

      <div className="fb-popover-list">
        {items.map((item) => (
          <div
            key={item.id}
            role="button"
            tabIndex={0}
            onClick={() => onSelectItem(item.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                onSelectItem(item.id);
              }
            }}
            className={`fb-popover-item ${item.unread ? "unread" : ""}`}
          >
            <div className="fb-popover-meta">
              <span>{item.category || item.type}</span>
              <span>{item.time}</span>
            </div>
            <h3>{item.title}</h3>
            <p>{item.message}</p>
          </div>
        ))}
      </div>

      <div className="fb-popover-foot">
        <Link href={centerHref} className="fb-dark-btn" onClick={onClose}>
          Open Notification &amp; Feedback Center
        </Link>
      </div>
    </div>
  );
}

export default function FeedbackAndAlertsPage() {
  const [selectedVisit, setSelectedVisit] = useState(COMPLETED_VISITS[0].id);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [feedbackList, setFeedbackList] = useState(INITIAL_FEEDBACKS);
  const [alerts, setAlerts] = useState(INITIAL_ALERTS);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const unreadCount = alerts.filter((a) => a.unread).length;

  useEffect(() => {
    function handleOutsideClick(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  function handleSubmitFeedback(e) {
    e.preventDefault();
    if (!comment.trim()) return;

    const visitObj =
      COMPLETED_VISITS.find((v) => v.id === selectedVisit) || COMPLETED_VISITS[0];

    const newEntry = {
      id: `FB-${Date.now()}`,
      doctor: visitObj.doctor,
      timestamp: "(2026-11-19 09:44 AM)",
      rating,
      status: "Status: Published",
      comment: comment.trim(),
    };

    setFeedbackList((prev) => [newEntry, ...prev]);
    setComment("");
    setRating(5);
  }

  function handleTriggerAlert(kind) {
    const newAlertsMap = {
      called: {
        id: `ALT-${Date.now()}`,
        type: "QUEUE CALL ALERT",
        category: "QUEUE CALL ALERT",
        icon: "🔔",
        title: "You Are Next — Token #12 Called",
        time: "Just now",
        message:
          "Please proceed to Cardiology Consultation Room 02 for Dr. Ananya Perera.",
        unread: true,
        variant: "booking",
      },
      delay: {
        id: `ALT-${Date.now()}`,
        type: "DELAY ALERT",
        category: "DELAY NOTICE",
        icon: "⏳",
        title: "Clinic Schedule Delay (15 mins)",
        time: "Just now",
        message:
          "Afternoon OPD session has been shifted by 15 minutes due to an urgent ward review.",
        unread: true,
        variant: "delay",
      },
      cancel: {
        id: `ALT-${Date.now()}`,
        type: "CANCELLATION NOTICE",
        category: "CANCELLATION NOTICE",
        icon: "✕",
        title: "Session Reschedule / Cancellation Notice",
        time: "Just now",
        message:
          "Your token is eligible for priority re-booking or a 100% automatic fee refund.",
        unread: true,
        variant: "cancel",
      },
    };

    setAlerts((prev) => [newAlertsMap[kind], ...prev]);
  }

  function handleMarkAllRead() {
    setAlerts((prev) => prev.map((a) => ({ ...a, unread: false })));
  }

  function handleSelectAlert(id) {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, unread: false } : a))
    );
  }

  return (
    <div className="fb-page">
      {/* Header */}
      <header className="fb-header">
        <div className="fb-container fb-header-inner">
          <Link href="/" className="fb-logo">
            <span className="fb-logo-icon">♥</span>
            <span>
              <strong className="fb-logo-title">MediChannel</strong>
              <small className="fb-logo-sub">Lanka Care Hospital</small>
            </span>
          </Link>

          <nav className="fb-nav">
            <Link href="/" className="fb-nav-link">Home</Link>
            <Link href="/doctors" className="fb-nav-link">Find Doctors</Link>
            <Link href="/specialisations" className="fb-nav-link">Specialisations</Link>
            <Link href="/sessions" className="fb-nav-link">Sessions</Link>
            <Link href="/notices" className="fb-nav-link">Notices &amp; Info</Link>
          </nav>

          <div className="fb-header-actions">
            <Link href="/patient/appointments/book_appointment" className="fb-btn-primary">
              Book Appointment
            </Link>

            <div className="fb-notif-wrap" ref={notifRef}>
              <button
                type="button"
                className="fb-icon-btn"
                aria-label="Notifications"
                onClick={() => setIsNotifOpen((prev) => !prev)}
              >
                🔔
                {unreadCount > 0 && <span className="fb-badge">{unreadCount}</span>}
              </button>

              {isNotifOpen && (
                <div className="fb-popover-pos">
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

            <Link href="/patient/profile" className="fb-user-pill">
              <span className="fb-user-badge">AD</span>
              <span className="fb-user-tag">Portal</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="fb-main">
        <div className="fb-container fb-stack">
          {/* Patient Banner */}
          <section className="fb-banner">
            <div className="fb-patient-info">
              <div className="fb-avatar">AD</div>
              <div>
                <div className="fb-name-row">
                  <h1>Ashi Dissanayake</h1>
                  <span className="fb-id-badge">PAT-9042</span>
                </div>
                <div className="fb-meta-row">
                  <span className="fb-blood">Blood Group: O+</span>
                  <span>• +94 77 452 8910</span>
                  <span>• ashi@example.com</span>
                </div>
              </div>
            </div>

            <Link href="/patient/appointments/book_appointment" className="fb-btn-primary">
              + New Appointment
            </Link>
          </section>

          {/* Portal Tabs */}
          <div className="fb-tabs">
            {PORTAL_TABS.map((tab) => {
              const isCurrent = tab.label === "Feedback & Alerts";
              return (
                <Link
                  key={tab.label}
                  href={tab.href}
                  className={`fb-tab ${isCurrent ? "active" : ""}`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>

          {/* Two-Column Workspace */}
          <div className="fb-grid">
            {/* Left Column */}
            <div className="fb-col-stack">
              <form className="fb-card" onSubmit={handleSubmitFeedback}>
                <h2>Rate Your Consultation Experience</h2>
                <p className="fb-subtitle">
                  Share feedback on your doctor and hospital experience (1–5 stars).
                </p>

                <div className="fb-field">
                  <label className="fb-label">SELECT COMPLETED VISIT</label>
                  <select
                    value={selectedVisit}
                    onChange={(e) => setSelectedVisit(e.target.value)}
                    className="fb-select"
                  >
                    {COMPLETED_VISITS.map((visit) => (
                      <option key={visit.id} value={visit.id}>
                        {visit.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fb-field">
                  <label className="fb-label">RATING (1 TO 5 STARS)</label>
                  <div className="fb-stars-row">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className={`fb-star-btn ${star <= rating ? "active" : ""}`}
                      >
                        ★
                      </button>
                    ))}
                    <span className="fb-rating-text">{rating} / 5</span>
                  </div>
                </div>

                <div className="fb-field">
                  <label className="fb-label">FEEDBACK COMMENT</label>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Tell us about consultation clarity, waiting time, and care quality..."
                    className="fb-textarea"
                  />
                </div>

                <button type="submit" className="fb-btn-primary fb-full-btn">
                  Submit Rating &amp; Feedback
                </button>
              </form>

              <div className="fb-card">
                <h2>Your Submitted Feedback Status</h2>

                <div className="fb-list">
                  {feedbackList.map((fb) => (
                    <div key={fb.id} className="fb-item-card">
                      <div className="fb-item-top">
                        <div>
                          <strong>{fb.doctor}</strong>
                          <span className="fb-time">{fb.timestamp}</span>
                        </div>
                        <span className="fb-status-pill">{fb.status}</span>
                      </div>

                      <div className="fb-item-stars">
                        {"★".repeat(fb.rating)}
                        <span className="fb-dim-stars">{"★".repeat(5 - fb.rating)}</span>
                      </div>

                      <p className="fb-comment">"{fb.comment}"</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="fb-card">
              <div className="fb-alerts-head">
                <div>
                  <h2>Patient Notifications &amp; Alerts</h2>
                  <p className="fb-subtitle">
                    Queue call alerts, delay notices, and cancellation updates.
                  </p>
                </div>
                <button type="button" className="fb-link-dark" onClick={handleMarkAllRead}>
                  Mark all read
                </button>
              </div>

              <div className="fb-test-box">
                <div className="fb-label">TEST REAL-TIME HOSPITAL ALERTS</div>
                <div className="fb-test-btns">
                  <button
                    type="button"
                    className="fb-test-btn teal"
                    onClick={() => handleTriggerAlert("called")}
                  >
                    + Trigger Called Alert
                  </button>
                  <button
                    type="button"
                    className="fb-test-btn amber"
                    onClick={() => handleTriggerAlert("delay")}
                  >
                    + Trigger Delay Notice
                  </button>
                  <button
                    type="button"
                    className="fb-test-btn rose"
                    onClick={() => handleTriggerAlert("cancel")}
                  >
                    + Trigger Cancellation Notice
                  </button>
                </div>
              </div>

              <div className="fb-list">
                {alerts.map((alert) => (
                  <div key={alert.id} className={`fb-alert-card ${alert.variant || "info"}`}>
                    <div className="fb-alert-meta">
                      <span className="fb-alert-type">
                        <span>{alert.icon}</span>
                        <span>{alert.type}</span>
                      </span>
                      <span className="fb-alert-time">{alert.time}</span>
                    </div>
                    <h3>{alert.title}</h3>
                    <p>{alert.message}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Dark Footer */}
      <footer className="fb-footer">
        <div className="fb-footer-grid">
          <div>
            <MediChannelLogo />
            <p className="fb-footer-about">
              JCI-accredited multi-specialty tertiary care hospital delivering
              compassionate clinical excellence, real-time outpatient digital
              queues, and secure telemedicine.
            </p>
            <div>
              <span className="fb-footer-badge">
                🛡️ ISO 9001 &amp; JCI Accredited Facility
              </span>
            </div>
          </div>

          <div>
            <h4 className="fb-footer-heading">PATIENT SERVICES</h4>
            <ul className="fb-footer-list">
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
            <h4 className="fb-footer-heading">CENTERS OF EXCELLENCE</h4>
            <ul className="fb-footer-list">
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
            <h4 className="fb-footer-heading">CONTACT &amp; HOURS</h4>
            <div className="fb-footer-contact">
              <p>📍 No. 148, Hospital Avenue, Western Province, Sri Lanka</p>
              <p className="fb-footer-phone">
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

        <div className="fb-footer-bottom-bar">
          <div className="fb-footer-bottom">
            <span>
              © 2026 MediChannel — Lanka Care Hospital. All rights reserved.
            </span>
            <div className="fb-footer-legal">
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