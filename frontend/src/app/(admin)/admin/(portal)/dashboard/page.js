"use client";

import "./dashboard.css";
import { ContactRound, FileReport } from "@deemlol/next-icons";
import { useCurrentUser } from "../../../../../components/auth/CurrentUserProvider";

export default function AdminDashboard() {
  const { user } = useCurrentUser();

  return (
    <main className="admin-dashboard">
      <header className="admin-header">
        <div>
          <p className="admin-brand">MEDICHANNEL / ADMIN</p>
          <h1>Admin Dashboard</h1>
          <p>Manage system users and administrative activities.</p>
        </div>
      </header>

      <section className="admin-welcome">
        <h2>{user?.fullName ? `Welcome, ${user.fullName}!` : "Welcome to the administration workspace"}</h2>
        <p>
          Manage staff accounts and monitor administrative activities
          through the MediChannel system.
        </p>
      </section>

      <section className="admin-management">
        <h2>Administration</h2>

        <div className="admin-card-grid">
          <a href="/admin/users" className="admin-card">
            <span className="admin-card-icon" aria-hidden="true">
              <ContactRound size={32} strokeWidth={1.7} />
            </span>
            <h3>User Management</h3>
            <p>Create and manage staff accounts.</p>
          </a>

          <a href="/admin/audit-logs" className="admin-card">
            <span className="admin-card-icon" aria-hidden="true">
              <FileReport size={32} strokeWidth={1.75} />
            </span>
            <h3>Audit Log</h3>
            <p>View administrative activity records.</p>
          </a>
        </div>
      </section>
            {/* Footer */}
      <footer className="admin-dashboard-footer">
        <p>
          © 2026 MediChannel. Hospital Management System.
        </p>
      </footer>
    </main>
  );
}

