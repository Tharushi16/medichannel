
import Link from "next/link";
import "./dashboard.css";
import { ContactRound, FileReport } from "@deemlol/next-icons";

const adminModules = [
  {
    title: "User Management",
    description:
      "Create staff accounts, manage account status, and reset staff passwords.",
    href: "/admin/users",
    action: "Manage staff accounts",
    icon: ContactRound,
    tag: "STAFF ADMINISTRATION",
  },
  {
    title: "Audit Logs",
    description:
      "Review recorded administrative activities and monitor system events.",
    href: "/admin/audit-logs",
    action: "View activity records",
    icon: FileReport,
    tag: "SYSTEM MONITORING",
  },
];

export default function AdminDashboard() {
  return (
    <main className="admin-dashboard">
      <header className="admin-dashboard-header">
        <div>
          <p className="admin-dashboard-eyebrow">
            MEDICHANNEL / ADMINISTRATION
          </p>
          <h1>Admin Dashboard</h1>
          <p className="admin-dashboard-subtitle">
            Manage staff access and monitor administrative activities.
          </p>
        </div>

        <span className="admin-dashboard-role">
          Administrator
        </span>
      </header>

      <section className="admin-dashboard-welcome">
        <div className="admin-welcome-content">
          <span className="admin-welcome-label">
            ADMINISTRATOR WORKSPACE
          </span>
          <h2>Welcome to MediChannel</h2>
          <p>
            Use this dashboard to manage staff accounts and review
            important system activities. Select a module below to continue.
          </p>
        </div>

        <div className="admin-welcome-symbol" aria-hidden="true">
          <span>♡</span>
        </div>
      </section>

      <section className="admin-dashboard-modules">
        <div className="admin-section-heading">
          <div>
            <h2>Administration</h2>
            <p>Choose a module to manage the system.</p>
          </div>
        </div>

        <div className="admin-module-grid">
          {adminModules.map((module) => {
            const Icon = module.icon;

            return (
              <Link
                href={module.href}
                key={module.href}
                className="admin-module-card"
              >
                <div className="admin-module-card-top">
                  <span className="admin-module-icon">
                    <Icon size={27} strokeWidth={1.7} />
                  </span>
                  <span className="admin-module-tag">
                    {module.tag}
                  </span>
                </div>

                <h3>{module.title}</h3>
                <p>{module.description}</p>

                <span className="admin-module-action">
                  {module.action}
                  <span aria-hidden="true">→</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="admin-dashboard-note">
        <div className="admin-note-icon" aria-hidden="true">
          i
        </div>
        <div>
          <h3>System administration</h3>
          <p>
            Staff account changes and administrative activities are
            managed through the connected MediChannel backend.
          </p>
        </div>
      </section>

      <footer className="admin-dashboard-footer">
        © 2026 MediChannel. Hospital Management System.
      </footer>
    </main>
  );
}
