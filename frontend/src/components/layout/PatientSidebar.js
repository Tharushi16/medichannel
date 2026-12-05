"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import "./patient-sidebar.css";
import LogoutButton from "./LogoutButton";
import { useCurrentUser, userInitials } from "../auth/CurrentUserProvider";

const patientMenu = [
  {
    title: "Dashboard",
    path: "/patient/dashboard",
  },
  {
    title: "Book appointment",
    path: "/patient/appointments/book_appointment",
  },
  {
    title: "Appointments & history",
    path: "/patient/appointments/appointments_history",
  },
  {
    title: "Live queue",
    path: "/patient/queue",
  },
  {
    title: "Online consultation",
    path: "/patient/online_consult",
  },
  {
    title: "Feedback",
    path: "/patient/feedback",
  },
  {
    title: "My profile",
    path: "/patient/profile",
  },
  
];

export default function PatientSidebar() {
  const pathname = usePathname();
  const { user } = useCurrentUser();

  return (
    <aside className="patient-sidebar" aria-label="Patient sidebar">
      <div className="patient-sidebar-brand">
        <div className="patient-logo-badge">M</div>
        <div className="patient-brand-info">
          <h2>MediChannel</h2>
          <span>PATIENT PORTAL</span>
        </div>
      </div>

      <nav className="patient-nav-menu" aria-label="Patient navigation">
        {patientMenu.map((item) => {
          const isActive =
            pathname === item.path || pathname.startsWith(item.path + "/");

          return (
            <Link
              key={item.path}
              href={item.path}
              className={`patient-nav-item ${isActive ? "active" : ""}`}
            >
              {item.title}
            </Link>
          );
        })}
      </nav>

      <div className="patient-sidebar-footer">
        <div className="patient-user-badge" aria-hidden="true">
          {userInitials(user)}
        </div>
        <LogoutButton className="patient-logout-btn" />
      </div>
    </aside>
  );
}
