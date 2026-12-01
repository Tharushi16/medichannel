"use client";

import "./doctor-topbar.css";

export default function DoctorTopbar() {
  return (
    <header className="doctor-topbar">

      {/* Hospital Branding */}
      <div className="doctor-topbar-brand">
        <div className="doctor-topbar-logo">
          <span>♡</span>
        </div>

        <div className="doctor-topbar-brand-info">
          <h2>MediChannel</h2>
          <span>LANKA CARE HOSPITAL</span>
        </div>
      </div>

      {/* Doctor Profile */}
      <div className="doctor-topbar-profile">
        <div className="doctor-topbar-avatar">
          DR
        </div>

        <div className="doctor-topbar-info">
          <strong>Doctor</strong>

          <span className="doctor-topbar-status">
            <span className="doctor-status-dot"></span>
            Active
          </span>
        </div>
      </div>

    </header>
  );
}

