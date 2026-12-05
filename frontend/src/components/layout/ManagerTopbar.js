"use client";

import "./manager-topbar.css";
import { useCurrentUser, userInitials } from "../auth/CurrentUserProvider";

export default function ManagerTopbar() {
  const { user, loading, config } = useCurrentUser();

  return (
    <header className="manager-topbar">

      {/* Hospital Branding */}
      <div className="manager-topbar-brand">
        <div className="manager-topbar-logo">
          <span>♡</span>
        </div>

        <div className="manager-topbar-brand-info">
          <h2>{config.appName}</h2>
          <span>{config.hospitalName}</span>
        </div>
      </div>

      {/* Manager Profile */}
      <div className="manager-topbar-profile">
        <div className="manager-topbar-avatar">
          {userInitials(user)}
        </div>

        <div className="manager-topbar-info">
          <strong>{user?.fullName || (loading ? "Loading account…" : "Account")}</strong>

          <span className="manager-topbar-status">
            <span className={`manager-status-dot ${user?.active === false ? "inactive" : ""}`}></span>
            {user ? (user.active ? "Active" : "Inactive") : "Unavailable"}
          </span>
        </div>
      </div>

    </header>
  );
}

