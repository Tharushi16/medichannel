
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Briefcase,
  BriefcaseMedical,
  BuildingHospital,
  CalendarStats,
  Contact,
  ContactRound,
  Invoice,
  ReportAnalytics,
  Speakerphone,
} from "@deemlol/next-icons";
import { apiFetch, userApiError } from "../../../../../lib/api";
import "./dashboard.css";

const managementItems = [
  {
    title: "Doctor Management",
    description: "Add, view and manage hospital doctors.",
    icon: BriefcaseMedical,
    link: "/manager/doctors",
    category: "MEDICAL STAFF",
  },
  {
    title: "Specialisation Management",
    description: "Manage available medical specialisations.",
    icon: Briefcase,
    link: "/manager/specialisations",
    category: "CONFIGURATION",
  },
  {
    title: "Room Management",
    description: "Manage consultation rooms.",
    icon: BuildingHospital,
    link: "/manager/rooms",
    category: "HOSPITAL FACILITIES",
  },
  {
    title: "Session Management",
    description: "Manage doctor sessions and schedules.",
    icon: CalendarStats,
    link: "/manager/sessions",
    category: "SCHEDULING",
  },
  {
    title: "Reception & Check-in",
    description: "Manage patient arrivals and check-ins.",
    icon: Contact,
    link: "/manager/reception",
    category: "PATIENT SERVICES",
  },
  {
    title: "Payment Management",
    description: "View and manage patient payments.",
    icon: Invoice,
    link: "/manager/payments",
    category: "FINANCE",
  },
  {
    title: "Walk-in Appointments",
    description: "Register patients without prior bookings.",
    icon: Contact,
    link: "/manager/walk-in",
    category: "APPOINTMENTS",
  },
  {
    title: "Notices & Feedback",
    description: "Manage hospital notices and feedback.",
    icon: Speakerphone,
    link: "/manager/notices",
    category: "COMMUNICATION",
  },
  {
    title: "Reports & Analytics",
    description: "View hospital activity and reports.",
    icon: ReportAnalytics,
    link: "/manager/reports",
    category: "REPORTING",
  },
];

const initialOverview = {
  totalDoctors: 0,
  activeDoctors: 0,
  totalPatients: 0,
  todaysAppointments: 0,
};

export default function ManagerDashboard() {
  const [overview, setOverview] = useState(initialOverview);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOverview() {
    setLoading(true);
    setError("");

    try {
      const [result, currentUser] = await Promise.all([
        apiFetch("/manager/overview"),
        fetch("/api/auth/me", {
          credentials: "include",
          cache: "no-store",
        })
          .then((response) =>
            response.ok ? response.json() : null
          )
          .catch(() => null),
      ]);

      setOverview(result);
      setUser(currentUser);
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to load the Manager dashboard."
        )
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  const statistics = [
    {
      label: "Total Doctors",
      value: overview.totalDoctors,
      icon: BriefcaseMedical,
      color: "navy",
      link: "/manager/doctors",
      description: "Registered doctors",
    },
    {
      label: "Active Doctors",
      value: overview.activeDoctors,
      icon: ContactRound,
      color: "teal",
      link: "/manager/doctors",
      description: "Currently active",
    },
    {
      label: "Total Patients",
      value: overview.totalPatients,
      icon: ContactRound,
      color: "blue",
      link: "/manager/reception",
      description: "Registered patients",
    },
    {
      label: "Today's Appointments",
      value: overview.todaysAppointments,
      icon: CalendarStats,
      color: "orange",
      link: "/manager/reception",
      description: "Scheduled for today",
    },
  ];

  const managerName = user?.fullName?.trim() || "Manager";
  const firstName = managerName.split(/\s+/)[0];

  const hour = new Date().getHours();

  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 18
        ? "Good afternoon"
        : "Good evening";

  return (
    <main className="manager-dashboard">
      <header className="manager-dashboard-header">
        <div>
          <p className="manager-dashboard-brand">
            MEDICHANNEL / MANAGEMENT
          </p>

          <h1>Manager Dashboard</h1>

          <p className="manager-dashboard-subtitle">
            Manage hospital operations and monitor daily activities.
          </p>
        </div>

        <div className="manager-profile">
          <div className="manager-avatar">
            {firstName.charAt(0).toUpperCase()}
          </div>

          <div>
            <strong>{managerName}</strong>
            <span>Hospital Manager</span>
          </div>
        </div>
      </header>

      <section className="manager-welcome">
        <div className="manager-welcome-content">
          <span className="manager-welcome-label">
            MANAGER WORKSPACE
          </span>

          <h2>
            {greeting}, {firstName}!
          </h2>

          <p>
            Here&apos;s your hospital overview. Manage staff,
            appointments, facilities and daily operations from
            one place.
          </p>
        </div>

        <div className="manager-welcome-decoration" aria-hidden="true">
          <span>+</span>
        </div>
      </section>

      {error && (
        <div className="manager-dashboard-error" role="alert">
          <span>{error}</span>

          <button
            type="button"
            onClick={loadOverview}
            disabled={loading}
          >
            Retry
          </button>
        </div>
      )}

      <section className="manager-overview-section">
        <div className="manager-section-heading">
          <div>
            <span className="manager-section-eyebrow">
              HOSPITAL OVERVIEW
            </span>
            <h2>Dashboard Overview</h2>
            <p>Key information about your hospital operations.</p>
          </div>

          <span className="manager-live-label">
            <span className="manager-live-dot" />
            Live data
          </span>
        </div>

        <div className="manager-statistics">
          {statistics.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                href={item.link}
                className="manager-stat-card"
                key={item.label}
                aria-label={`View ${item.label}`}
              >
                <div className={`manager-stat-icon ${item.color}`}>
                  <Icon size={24} strokeWidth={1.7} />
                </div>

                <div className="manager-stat-content">
                  <p>{item.label}</p>

                  <h3>
                    {loading ? "—" : (item.value ?? 0)}
                  </h3>

                  <span>{item.description}</span>
                </div>

                <span className="manager-stat-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="manager-management-section">
        <div className="manager-section-heading">
          <div>
            <span className="manager-section-eyebrow">
              MANAGEMENT TOOLS
            </span>
            <h2>Hospital Management</h2>
            <p>
              Select a module to manage a specific hospital activity.
            </p>
          </div>
        </div>

        <div className="manager-management-grid">
          {managementItems.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                href={item.link}
                className="manager-management-card"
                key={item.title}
              >
                <div className="manager-management-card-top">
                  <div className="manager-card-icon">
                    <Icon size={24} strokeWidth={1.7} />
                  </div>

                  <span className="manager-card-category">
                    {item.category}
                  </span>
                </div>

                <h3>{item.title}</h3>

                <p>{item.description}</p>

                <span className="manager-card-link">
                  Open module
                  <span aria-hidden="true">→</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <footer className="manager-dashboard-footer">
        © 2026 MediChannel. Hospital Management System.
      </footer>
    </main>
  );
}
