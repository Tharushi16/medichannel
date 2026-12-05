
"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import PatientSidebar from "../../../../components/layout/PatientSidebar";
import { CurrentUserProvider } from "../../../../components/auth/CurrentUserProvider";
import "./patient-layout.css";

export default function PatientLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  // Close mobile drawer automatically when navigating to another page
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <CurrentUserProvider>
      <div className="patient-layout">
      {/* Left Sidebar on Desktop */}
      <div className="patient-sidebar-desktop">
        <PatientSidebar />
      </div>

      {/* Mobile Drawer Sidebar */}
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
            <PatientSidebar />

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

      {/* Right Main Content */}
      <div className="patient-main-area">
        <header className="patient-mobile-bar">
          <div className="patient-mobile-brand">
            <div className="patient-mobile-badge">M</div>

            <div>
              <p className="patient-mobile-title">MediChannel</p>
              <span className="patient-mobile-sub">
                PATIENT PORTAL
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="patient-menu-toggle"
          >
            ☰ Menu
          </button>
        </header>

        {/* Main Page Content */}
        <main className="patient-content">
          {children}
        </main>
      </div>
      </div>
    </CurrentUserProvider>
  );
}

