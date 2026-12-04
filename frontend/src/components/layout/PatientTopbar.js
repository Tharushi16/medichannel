
"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Menu,
  Bell,
  ChevronDown,
  HeartPulse,
} from "lucide-react";

import { apiFetch } from "../../lib/api";
import "./patient-topbar.css";

const pageTitles = [
  ["/patient/dashboard", "Dashboard"],
  ["/patient/appointments/book_appointment", "Book Appointment"],
  ["/patient/appointments/appointments_history", "Appointments & History"],
  ["/patient/queue", "Live Queue"],
  ["/patient/online_consult", "Online Consultation"],
  ["/patient/feedback", "Feedback"],
  ["/patient/profile", "My Profile"],
];

export default function PatientTopbar({ onMenuClick }) {
  const pathname = usePathname();
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;

    apiFetch("/auth/me")
      .then((account) => {
        if (active) setUser(account);
      })
      .catch(() => {
        if (active) setUser(null);
      });

    return () => {
      active = false;
    };
  }, []);

  const currentPage =
    pageTitles.find(([path]) =>
      pathname === path || pathname.startsWith(path + "/")
    )?.[1] || "Patient Portal";

  const initials = user?.fullName
    ? user.fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
    : "P";

  return (
    <header className="patient-topbar">
      {/* Left section */}
      <div className="patient-topbar-left">
        <button
          type="button"
          className="patient-topbar-menu"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={22} />
        </button>

        <div className="patient-topbar-heading">
          <div className="patient-topbar-breadcrumb">
            <HeartPulse size={14} />
            <span>MediChannel</span>
            <span className="patient-breadcrumb-separator">/</span>
            <span>Patient Portal</span>
          </div>

          <h1>{currentPage}</h1>
        </div>
      </div>

      {/* Right section */}
      <div className="patient-topbar-right">
        <div className="patient-topbar-welcome">
          <span>Welcome back,</span>
          <strong>{user?.fullName || "Patient"}</strong>
        </div>

        <div className="patient-topbar-avatar" title={user?.fullName || "Patient"}>
          {initials}
        </div>
      </div>
    </header>
  );
}
