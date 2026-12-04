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
    link: "/manager/doctors"
  },
  {
    title: "Specialisation Management",
    description: "Manage available medical specialisations.",
    icon: Briefcase,
    link: "/manager/specialisations"
  },
  {
    title: "Room Management",
    description: "Manage consultation rooms.",
    icon: BuildingHospital,
    link: "/manager/rooms"
  },
  {
    title: "Session Management",
    description: "Manage doctor sessions and schedules.",
    icon: CalendarStats,
    link: "/manager/sessions"
  },
  {
    title: "Reception & Check-in",
    description: "Manage patient arrivals and check-ins.",
    icon: Contact,
    link: "/manager/reception"
  },
  {
    title: "Payment Management",
    description: "View and manage patient payments.",
    icon: Invoice,
    link: "/manager/payments"
  },
  {
    title: "Walk-in Appointments",
    description: "Register patients without prior bookings.",
    icon: Contact,
    link: "/manager/walk-in"
  },
  {
    title: "Notices & Feedback",
    description: "Manage hospital notices and feedback.",
    icon: Speakerphone,
    link: "/manager/notices"
  },
  {
    title: "Reports & Analytics",
    description: "View hospital activity and reports.",
    icon: ReportAnalytics,
    link: "/manager/reports"
  }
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
      // Load dashboard data and authenticated manager information.
      const [result, currentUser] = await Promise.all([
        apiFetch("/manager/overview"),
        fetch("/api/auth/me", {
          credentials: "include",
          cache: "no-store"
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
      color: "purple",
      link: "/manager/doctors"
    },
    {
      label: "Active Doctors",
      value: overview.activeDoctors,
      icon: ContactRound,
      color: "green",
      link: "/manager/doctors"
    },
    {
      label: "Total Patients",
      value: overview.totalPatients,
      icon: ContactRound,
      color: "blue",
      link: "/manager/reception"
    },
    {
      label: "Today's Appointments",
      value: overview.todaysAppointments,
      icon: CalendarStats,
      color: "orange",
      link: "/manager/reception"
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

      {/* Dashboard Header */}
      <header className="manager-dashboard-header">
        <div>
          <p className="manager-dashboard-brand">
            MEDICHANNEL / MANAGER
          </p>

          <h1>Manager Dashboard</h1>

          <p>
            Manage hospital operations and daily activities.
          </p>
        </div>
      </header>

      {/* Welcome Section */}
      <section className="manager-welcome">
        <h2>
          {greeting}, {firstName}!
        </h2>

        <p>
          Here&apos;s your live hospital overview. Use the
          shortcuts below to keep today&apos;s operations
          moving smoothly.
        </p>
      </section>

      {/* Error Message */}
      {error && (
        <div
          className="manager-dashboard-error"
          role="alert"
        >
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

      {/* Statistics Cards */}
      <section className="manager-statistics">
        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              href={item.link}
              className="manager-stat-card"
              key={item.label}
              aria-label={`View ${item.label}`}
            >
              <div
                className={`manager-stat-icon ${item.color}`}
                aria-hidden="true"
              >
                <Icon size={24} strokeWidth={1.7} />
              </div>

              <div>
                <p>{item.label}</p>

                <h2>
                  {loading ? "—" : item.value}
                </h2>

                <span className="manager-stat-link">
                  View details →
                </span>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Hospital Management */}
      <section className="manager-management-section">
        <div className="manager-section-heading">
          <div>
            <h2>Hospital Management</h2>

            <p>
              Select a section to manage hospital activities.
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
                <div
                  className="manager-card-icon"
                  aria-hidden="true"
                >
                  <Icon size={23} strokeWidth={1.7} />
                </div>

                <h3>{item.title}</h3>

                <p>{item.description}</p>

                <span className="manager-card-link">
                  Open section →
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="manager-dashboard-footer">
        <p>
          © 2026 MediChannel. Hospital Management System.
        </p>
      </footer>

    </main>
  );
}

