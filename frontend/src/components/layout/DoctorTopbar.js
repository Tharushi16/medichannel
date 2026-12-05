"use client";

import "./doctor-topbar.css";
import { useCurrentUser, userInitials } from "../auth/CurrentUserProvider";

export default function DoctorTopbar() {
  const { user, loading, config } = useCurrentUser();

  return (
    <header className="doctor-topbar">

      {/* Hospital Branding */}
      <div className="doctor-topbar-brand">
        <div className="doctor-topbar-logo">
          <span>♡</span>
        </div>

        <div className="doctor-topbar-brand-info">
          <h2>{config.appName}</h2>
          <span>{config.hospitalName}</span>
        </div>
      </div>

      {/* Doctor Profile */}
      <div className="doctor-topbar-profile">
        <div className="doctor-topbar-avatar">
          {userInitials(user)}
        </div>

        <div className="doctor-topbar-info">
          <strong>{user?.fullName || (loading ? "Loading account…" : "Account")}</strong>

          <span className="doctor-topbar-status">
            <span className={`doctor-status-dot ${user?.active === false ? "inactive" : ""}`}></span>
            {user ? (user.active ? "Active" : "Inactive") : "Unavailable"}
          </span>
        </div>
      </div>

    </header>
  );
}

