"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import "./profile.css";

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

const INITIAL_PROFILE = {
  fullName: "Ashi Dissanayake",
  email: "ashi@example.com",
  phone: "+94 77 452 8910",
  dateOfBirth: "06/14/1991",
  bloodGroup: "O+",
  emergencyContact: "Nadeesha Dissanayake (+94 71 889 3321)",
  address: "42 Galle Road, Kalutara North, Western Province",
};

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const TABS = [
  { label: "Overview", href: "/patient/overview" },
  {
    label: "Appointments & History (4)",
    href: "/patient/appointments/appointments_history",
  },
  { label: "Live Queue Tracker", href: "/patient/queue" },
  { label: "My Profile", href: "/patient/profile" },
  { label: "Feedback & Alerts", href: "/patient/feedback" },
];

function MediChannelLogo() {
  return (
    <div className="profile-footer-logo">
      <div className="profile-footer-logo-badge">♥</div>
      <span className="profile-footer-brand-name">MediChannel</span>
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

export default function PatientProfilePage() {
  const [profile, setProfile] = useState(INITIAL_PROFILE);
  const [draft, setDraft] = useState(INITIAL_PROFILE);
  const [isEditing, setIsEditing] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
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

  const handleEditClick = () => {
    setDraft(profile);
    setIsEditing(true);
    setSavedBanner(false);
  };

  const handleCancelEdit = () => {
    setDraft(profile);
    setIsEditing(false);
  };

  const handleSave = (e) => {
    e.preventDefault();
    setProfile(draft);
    setIsEditing(false);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  const handleChange = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const currentData = isEditing ? draft : profile;

  return (
    <div className="profile-page">
      {/* Top White Navigation Bar */}
      <header className="top-nav">
        <div className="container-wide top-nav-inner">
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
      <main className="profile-main">
        <div className="container-content profile-stack">
          {/* Patient Identity Banner */}
          <div className="identity-banner">
            <div className="identity-left">
              <div className="identity-avatar">AD</div>
              <div>
                <div className="identity-name-row">
                  <h2 className="identity-name">{profile.fullName}</h2>
                  <span className="pat-badge">PAT-9042</span>
                </div>

                <div className="identity-meta">
                  <span style={{ fontWeight: 600, color: "#fb7185" }}>
                    Blood Group: {profile.bloodGroup}
                  </span>
                  <span>•</span>
                  <span>{profile.phone}</span>
                  <span>•</span>
                  <span>{profile.email}</span>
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
            {TABS.map((tab) => {
              const isCurrent = tab.label === "My Profile";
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

          {savedBanner && (
            <div className="saved-banner">
              <span>✓ Patient personal details updated successfully.</span>
              <button
                type="button"
                onClick={() => setSavedBanner(false)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#6ee7b7",
                  cursor: "pointer",
                  fontSize: "12px",
                }}
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Patient Personal Details Form */}
          <form onSubmit={handleSave} className="profile-card">
            <div className="card-header">
              <div>
                <h1 className="card-title">Patient Personal Details</h1>
                <p className="card-sub">
                  Keep your contact and medical profile accurate for prescriptions
                  and emergency alerts.
                </p>
              </div>

              {!isEditing ? (
                <button
                  type="button"
                  onClick={handleEditClick}
                  className="btn-edit"
                >
                  <span>✏️</span>
                  <span>Edit Profile</span>
                </button>
              ) : (
                <div className="edit-actions">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="btn-cancel"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-save">
                    Save Changes
                  </button>
                </div>
              )}
            </div>

            <div className="fields-grid">
              <div>
                <label className="field-label">FULL NAME</label>
                <input
                  type="text"
                  readOnly={!isEditing}
                  value={currentData.fullName}
                  onChange={(e) => handleChange("fullName", e.target.value)}
                  className={`field-input ${isEditing ? "editing" : ""}`}
                />
              </div>

              <div>
                <label className="field-label">EMAIL ADDRESS</label>
                <input
                  type="email"
                  readOnly={!isEditing}
                  value={currentData.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  className={`field-input ${isEditing ? "editing" : ""}`}
                />
              </div>

              <div>
                <label className="field-label">PHONE NUMBER</label>
                <input
                  type="tel"
                  readOnly={!isEditing}
                  value={currentData.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  className={`field-input ${isEditing ? "editing" : ""}`}
                />
              </div>

              <div>
                <label className="field-label">DATE OF BIRTH</label>
                <input
                  type="text"
                  readOnly={!isEditing}
                  value={currentData.dateOfBirth}
                  onChange={(e) => handleChange("dateOfBirth", e.target.value)}
                  placeholder="MM/DD/YYYY"
                  className={`field-input ${isEditing ? "editing" : ""}`}
                />
              </div>

              <div>
                <label className="field-label">BLOOD GROUP</label>
                <select
                  disabled={!isEditing}
                  value={currentData.bloodGroup}
                  onChange={(e) => handleChange("bloodGroup", e.target.value)}
                  className={`field-input ${isEditing ? "editing" : ""}`}
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label">EMERGENCY CONTACT</label>
                <input
                  type="text"
                  readOnly={!isEditing}
                  value={currentData.emergencyContact}
                  onChange={(e) =>
                    handleChange("emergencyContact", e.target.value)
                  }
                  className={`field-input ${isEditing ? "editing" : ""}`}
                />
              </div>

              <div className="field-full">
                <label className="field-label">RESIDENTIAL ADDRESS</label>
                <input
                  type="text"
                  readOnly={!isEditing}
                  value={currentData.address}
                  onChange={(e) => handleChange("address", e.target.value)}
                  className={`field-input ${isEditing ? "editing" : ""}`}
                />
              </div>
            </div>
          </form>
        </div>
      </main>

      {/* Dark Footer */}
      <footer className="profile-footer">
        <div className="profile-footer-grid">
          <div>
            <MediChannelLogo />
            <p className="profile-footer-about">
              JCI-accredited multi-specialty tertiary care hospital delivering
              compassionate clinical excellence, real-time outpatient digital
              queues, and secure telemedicine.
            </p>
            <div>
              <span className="profile-footer-badge">
                🛡️ ISO 9001 &amp; JCI Accredited Facility
              </span>
            </div>
          </div>

          <div>
            <h4 className="profile-footer-heading">PATIENT SERVICES</h4>
            <ul className="profile-footer-list">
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
            <h4 className="profile-footer-heading">CENTERS OF EXCELLENCE</h4>
            <ul className="profile-footer-list">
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
            <h4 className="profile-footer-heading">CONTACT &amp; HOURS</h4>
            <div className="profile-footer-contact">
              <p>📍 No. 148, Hospital Avenue, Western Province, Sri Lanka</p>
              <p className="profile-footer-phone">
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

        <div className="profile-footer-bottom-bar">
          <div className="profile-footer-bottom">
            <span>
              © 2026 MediChannel — Lanka Care Hospital. All rights reserved.
            </span>
            <div className="profile-footer-legal">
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