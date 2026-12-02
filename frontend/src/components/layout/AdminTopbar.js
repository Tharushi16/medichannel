"use client";

import "./admin-topbar.css";

export default function AdminTopbar() {
  return (
    <header className="admin-topbar">

      {/* Hospital Branding */}
      <div className="admin-topbar-brand">
        <div className="admin-topbar-logo">
          <span>♡</span>
        </div>

        <div className="admin-topbar-brand-info">
          <h2>MediChannel</h2>
          <span>LANKA CARE HOSPITAL</span>
        </div>
      </div>

      {/* Admin Profile */}
      <div className="admin-topbar-profile">
        <div className="admin-topbar-avatar">
          AD
        </div>

        <div className="admin-topbar-info">
          <strong>Administrator</strong>

          <span className="admin-topbar-status">
            <span className="admin-status-dot"></span>
            Active
          </span>
        </div>
      </div>

    </header>
  );
}

