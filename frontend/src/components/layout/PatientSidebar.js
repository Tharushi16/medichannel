
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  LayoutDashboard,
  CalendarPlus,
  CalendarDays,
  Activity,
  Video,
  MessageSquare,
  UserRound,
  HeartPulse,
  ChevronRight,
} from "lucide-react";

import "./patient-sidebar.css";
import LogoutButton from "./LogoutButton";
import { useCurrentUser, userInitials } from "../auth/CurrentUserProvider";

const patientMenu = [
  {
    title: "Dashboard",
    path: "/patient/dashboard",
    icon: LayoutDashboard,
    section: "MAIN MENU",
  },
  {
    title: "Book appointment",
    path: "/patient/appointments/book_appointment",
    icon: CalendarPlus,
  },
  {
    title: "Appointments & history",
    path: "/patient/appointments/appointments_history",
    icon: CalendarDays,
  },
  {
    title: "Live queue",
    path: "/patient/queue",
    icon: Activity,
    section: "SERVICES",
  },
  {
    title: "Online consultation",
    path: "/patient/online_consult",
    icon: Video,
  },
  {
    title: "Feedback",
    path: "/patient/feedback",
    icon: MessageSquare,
    section: "ACCOUNT",
  },
  {
    title: "My profile",
    path: "/patient/profile",
    icon: UserRound,
  },
];

export default function PatientSidebar() {
  const pathname = usePathname();
  const { user } = useCurrentUser();

  return (
    <aside
      className="patient-sidebar"
      aria-label="Patient sidebar"
    >
      {/* Brand */}
      <div className="patient-sidebar-brand">
        <div className="patient-logo-badge">
          <HeartPulse size={23} strokeWidth={2.4} />
        </div>

        <div className="patient-brand-info">
          <h2>MediChannel</h2>
          <span>Patient Portal</span>
        </div>
      </div>

      {/* Portal label */}
      <div className="patient-sidebar-welcome">
        <span className="patient-welcome-dot" />
        <span>YOUR HEALTH, OUR PRIORITY</span>
      </div>

      {/* Navigation */}
      <nav
        className="patient-nav-menu"
        aria-label="Patient navigation"
      >
        {patientMenu.map((item) => {
          const isActive =
            pathname === item.path ||
            pathname.startsWith(item.path + "/");

          const Icon = item.icon;

          return (
            <div key={item.path}>
              {item.section && (
                <div className="patient-nav-section">
                  {item.section}
                </div>
              )}

              <Link
                href={item.path}
                className={`patient-nav-item ${
                  isActive ? "active" : ""
                }`}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="patient-nav-icon">
                  <Icon size={19} strokeWidth={1.9} />
                </span>

                <span className="patient-nav-title">
                  {item.title}
                </span>

                {isActive && (
                  <ChevronRight
                    className="patient-nav-arrow"
                    size={16}
                  />
                )}
              </Link>
            </div>
          );
        })}
      </nav>

      {/* User and logout */}
      <div className="patient-sidebar-footer">
        <div className="patient-user-badge" aria-hidden="true">
          {userInitial}
        </div>

        <div className="patient-user-info">
          <strong>Patient Account</strong>
          <span>Personal portal</span>
        </div>

        <LogoutButton />
      </div>
    </aside>
  );
}
