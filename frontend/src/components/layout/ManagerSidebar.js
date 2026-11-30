
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import "./manager-sidebar.css";
import LogoutButton from "./LogoutButton";
import {
  Briefcase,
  BriefcaseMedical,
  BuildingHospital,
  CalendarStats,
  Contact,
  HomeAnalytics,
  Invoice,
  ReportAnalytics,
  Speakerphone,
} from "@deemlol/next-icons";

const managerMenu = [
  {
    title: "Dashboard",
    path: "/manager/dashboard",
    icon: HomeAnalytics,
  },
  {
    title: "Manage Doctors",
    path: "/manager/doctors",
    icon: BriefcaseMedical,
  },
  {
    title: "Specialisations",
    path: "/manager/specialisations",
    icon: Briefcase,
  },
  {
    title: "Manage Rooms",
    path: "/manager/rooms",
    icon: BuildingHospital,
  },
  {
    title: "Manage Sessions",
    path: "/manager/sessions",
    icon: CalendarStats,
  },
  {
    title: "Reception",
    path: "/manager/reception",
    icon: Contact,
  },
  {
    title: "Payments",
    path: "/manager/payments",
    icon: Invoice,
  },
  {
    title: "Walk-ins",
    path: "/manager/walk-in",
    icon: Contact,
  },
  {
    title: "Notices",
    path: "/manager/notices",
    icon: Speakerphone,
  },
  {
    title: "Reports",
    path: "/manager/reports",
    icon: ReportAnalytics,
  },
];

export default function ManagerSidebar() {
  const pathname = usePathname();

  return (
    <aside className="manager-sidebar">
      <div className="manager-sidebar-brand">
        <div className="manager-logo">M</div>
        <div>
          <h2>MediChannel</h2>
          <span>MANAGER PANEL</span>
        </div>
      </div>

      <nav className="manager-navigation">
        {managerMenu.map((item) => {
          const active =
            pathname === item.path ||
            pathname.startsWith(item.path + "/");
          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              href={item.path}
              className={`manager-nav-link ${active ? "active" : ""}`}
            >
              <span className="manager-nav-icon" aria-hidden="true">
                <Icon size={19} strokeWidth={1.7} />
              </span>
              <span>{item.title}</span>
            </Link>
          );
        })}
      </nav>

      <div className="manager-sidebar-footer">
        <LogoutButton className="manager-logout" />
        <p>© 2026 MediChannel</p>
      </div>
    </aside>
  );
}
