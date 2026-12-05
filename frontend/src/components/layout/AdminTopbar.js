"use client";

import "./admin-topbar.css";
import { useCurrentUser, userInitials } from "../auth/CurrentUserProvider";

export default function AdminTopbar() {
  const { user, loading, config } = useCurrentUser();

  return (
    <header className="admin-topbar">

      {/* Hospital Branding */}
      <div className="admin-topbar-brand">
        <div className="admin-topbar-logo">
          <span>♡</span>
        </div>

        <div className="admin-topbar-brand-info">
          <h2>{config.appName}</h2>
          <span>{config.hospitalName}</span>
        </div>
      </div>

      {/* Admin Profile */}
      <div className="admin-topbar-profile">
        <div className="admin-topbar-avatar">
          {userInitials(user)}
        </div>

        <div className="admin-topbar-info">
          <strong>{user?.fullName || (loading ? "Loading account…" : "Account")}</strong>

          <span className="admin-topbar-status">
            <span className={`admin-status-dot ${user?.active === false ? "inactive" : ""}`}></span>
            {user ? (user.active ? "Active" : "Inactive") : "Unavailable"}
          </span>
        </div>
      </div>

    </header>
  );
}

