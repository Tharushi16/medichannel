"use client";

import { usePathname } from "next/navigation";
import { HeartPulse, Menu } from "lucide-react";

import "./staff-shell.css";
import { useCurrentUser, userInitials } from "../auth/CurrentUserProvider";

/** Patient-style topbar used by the Doctor, Manager and Admin portals. */
export default function StaffTopbar({ menu, panelName, roleLabel, onMenuClick }) {
  const pathname = usePathname();
  const { user } = useCurrentUser();

  const currentPage =
    menu.find(
      (item) =>
        pathname === item.path || pathname.startsWith(item.path + "/")
    )?.title || panelName;

  const displayName = user?.fullName || roleLabel;
  const initials = userInitials(user, roleLabel.slice(0, 2).toUpperCase());

  return (
    <header className="staff-topbar">
      {/* Left section */}
      <div className="staff-topbar-left">
        <button
          type="button"
          className="staff-topbar-menu"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={22} />
        </button>

        <div className="staff-topbar-heading">
          <div className="staff-topbar-breadcrumb">
            <HeartPulse size={14} />
            <span>MediChannel</span>
            <span className="staff-breadcrumb-separator">/</span>
            <span>{panelName}</span>
          </div>

          <h1>{currentPage}</h1>
        </div>
      </div>

      {/* Right section */}
      <div className="staff-topbar-right">
        <div className="staff-topbar-welcome">
          <span>Welcome back,</span>
          <strong>{displayName}</strong>
        </div>

        <div className="staff-topbar-avatar" title={displayName}>
          {initials}
        </div>
      </div>
    </header>
  );
}
