
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import "./admin-sidebar.css";
import LogoutButton from "./LogoutButton";
import { ContactRound as User, FileReport, HomeAnalytics } from "@deemlol/next-icons";

const adminMenu = [
  {
    title: "Dashboard",
    path: "/admin/dashboard",
    icon: HomeAnalytics,
  },
  {
    title: "User Management",
    path: "/admin/users",
    icon: User,
  },
  {
    title: "Audit Logs",
    path: "/admin/audit-logs",
    icon: FileReport,
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-brand">
        <div className="admin-logo">M</div>
        <div>
          <h2>MediChannel</h2>
          <span>ADMIN PANEL</span>
        </div>
      </div>

      <div className="admin-profile">
        <div className="admin-avatar">A</div>
        <div>
          <strong>Administrator</strong>
          <span>System Admin</span>
        </div>
      </div>

      <div className="admin-menu-heading">MAIN MENU</div>

      <nav className="admin-navigation">
        {adminMenu.map((item) => {
          const active = pathname === item.path;
          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              href={item.path}
              className={`admin-nav-link ${active ? "active" : ""}`}
            >
              <span className="admin-nav-icon" aria-hidden="true">
                <Icon size={19} strokeWidth={1.7} />
              </span>
              <span>{item.title}</span>
            </Link>
          );
        })}
      </nav>

      <div className="admin-sidebar-footer">
        <LogoutButton className="admin-logout" />
        <p>© 2026 MediChannel</p>
      </div>
    </aside>
  );
}
