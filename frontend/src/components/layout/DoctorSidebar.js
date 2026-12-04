"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import "./doctor-sidebar.css";
import LogoutButton from "./LogoutButton";
import {
  BriefcaseMedical,
  CalendarStats,
  ContactRound,
  HomeAnalytics,
  Monitor,
} from "@deemlol/next-icons";

const doctorMenu = [
  {
    title: "Dashboard",
    path: "/doctor/dashboard",
    icon: HomeAnalytics,
  },
  {
    title: "My Sessions",
    path: "/doctor/sessions",
    icon: CalendarStats,
  },
  {
    title: "Patient List",
    path: "/doctor/patients",
    icon: ContactRound,
  },
  {
    title: "Consultations",
    path: "/doctor/consultations",
    icon: BriefcaseMedical,
  },
  {
    title: "Online Consultations",
    path: "/doctor/online-consultations",
    icon: Monitor,
  },
];

export default function DoctorSidebar() {
  const pathname = usePathname();

  return (
    <aside className="doctor-sidebar">
      <div className="doctor-sidebar-brand">
        <div className="doctor-logo">M
        </div>

        <div className="doctor-brand-info">
          <h2>MediChannel</h2>
          <span>DOCTOR PANEL</span>
        </div>
      </div>

      <nav className="doctor-navigation">
        {doctorMenu.map((item) => {
          const active =
            pathname === item.path ||
            pathname.startsWith(item.path + "/");

          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              href={item.path}
              className={`doctor-nav-link ${
                active ? "active" : ""
              }`}
            >
              <span className="doctor-nav-icon" aria-hidden="true">
                <Icon size={19} strokeWidth={1.7} />
              </span>

              <span>{item.title}</span>
            </Link>
          );
        })}
      </nav>

      <div className="doctor-sidebar-footer">
        <LogoutButton className="doctor-logout" />
        <p>© 2026 MediChannel</p>
      </div>
    </aside>
  );
}

