"use client";

import "./manager-topbar.css";

export default function ManagerTopbar() {
  return (
    <header className="manager-topbar">

      {/* Hospital Branding */}
      <div className="manager-topbar-brand">
        <div className="manager-topbar-logo">
          <span>♡</span>
        </div>

        <div className="manager-topbar-brand-info">
          <h2>MediChannel</h2>
          <span>LANKA CARE HOSPITAL</span>
        </div>
      </div>

      {/* Manager Profile */}
      <div className="manager-topbar-profile">
        <div className="manager-topbar-avatar">
          MG
        </div>

        <div className="manager-topbar-info">
          <strong>Manager</strong>

          <span className="manager-topbar-status">
            <span className="manager-status-dot"></span>
            Active
          </span>
        </div>
      </div>

    </header>
  );
}

