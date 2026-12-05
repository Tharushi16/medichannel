
"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";

import PatientSidebar from "../../../../components/layout/PatientSidebar";
import PatientTopbar from "../../../../components/layout/PatientTopbar";

import "./patient-layout.css";

export default function PatientLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <div className="patient-layout">
      {/* Desktop Sidebar */}
      <div className="patient-sidebar-desktop">
        <PatientSidebar userInitial="P" />
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div
          className="patient-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile patient menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMobileOpen(false);
            }
          }}
        >
          <div className="patient-drawer-panel">
            <PatientSidebar userInitial="P" />

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="patient-drawer-close"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="patient-main-area">
        <PatientTopbar onMenuClick={() => setMobileOpen(true)} />

        <main className="patient-content">
          {children}
        </main>
      </div>
    </div>
  );
}
