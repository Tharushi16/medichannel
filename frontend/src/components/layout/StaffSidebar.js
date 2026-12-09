"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, HeartPulse } from "lucide-react";

import "./staff-shell.css";
import LogoutButton from "./LogoutButton";
import { useCurrentUser, userInitials } from "../auth/CurrentUserProvider";

/** Patient-style sidebar used by the Doctor, Manager and Admin portals. */
export default function StaffSidebar({ menu, panelName, roleLabel, ariaLabel }) {
  const pathname = usePathname();
  const { user } = useCurrentUser();
  const initials = userInitials(user, roleLabel.slice(0, 2).toUpperCase());

  return (
    <aside className="staff-sidebar" aria-label={ariaLabel}>
      {/* Brand */}
      <div className="staff-sidebar-brand">
        <div className="staff-logo-badge">
          <HeartPulse size={23} strokeWidth={2.4} />
        </div>

        <div className="staff-brand-info">
          <h2>MediChannel</h2>
          <span>{panelName}</span>
        </div>
      </div>

      {/* Hospital label */}
      <div className="staff-sidebar-welcome">
        <span className="staff-welcome-dot" />
        <span>LANKA CARE HOSPITAL</span>
      </div>

      {/* Navigation */}
      <nav className="staff-nav-menu" aria-label={`${roleLabel} navigation`}>
        {menu.map((item) => {
          const isActive =
            pathname === item.path || pathname.startsWith(item.path + "/");

          const Icon = item.icon;

          return (
            <div key={item.path}>
              {item.section && (
                <div className="staff-nav-section">{item.section}</div>
              )}

              <Link
                href={item.path}
                className={`staff-nav-item ${isActive ? "active" : ""}`}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="staff-nav-icon">
                  <Icon size={19} strokeWidth={1.9} />
                </span>

                <span className="staff-nav-title">{item.title}</span>

                {isActive && (
                  <ChevronRight className="staff-nav-arrow" size={16} />
                )}
              </Link>
            </div>
          );
        })}
      </nav>

      {/* User and logout */}
      <div className="staff-sidebar-footer">
        <div className="staff-user-badge" aria-hidden="true">
          {initials}
        </div>

        <div className="staff-user-info">
          <strong>{user?.fullName || roleLabel}</strong>
          <span>{roleLabel} account</span>
        </div>

        <LogoutButton />
      </div>
    </aside>
  );
}
