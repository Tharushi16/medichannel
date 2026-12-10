"use client";

import {
  Briefcase,
  BriefcaseMedical,
  BuildingHospital,
  CalendarStats,
  Contact,
  HomeAnalytics,
  Invoice,
  ReportAnalytics,
  Speakerphone,
} from "@deemlol/next-icons";

import StaffSidebar from "./StaffSidebar";

export const managerMenu = [
  {
    title: "Dashboard",
    path: "/manager/dashboard",
    icon: HomeAnalytics,
    section: "MAIN MENU",
  },
  {
    title: "Manage Doctors",
    path: "/manager/doctors",
    icon: BriefcaseMedical,
    section: "HOSPITAL SETUP",
  },
  {
    title: "Specialisations",
    path: "/manager/specialisations",
    icon: Briefcase,
  },
  {
    title: "Manage Rooms",
    path: "/manager/rooms",
    icon: BuildingHospital,
  },
  {
    title: "Manage Sessions",
    path: "/manager/sessions",
    icon: CalendarStats,
    section: "OPERATIONS",
  },
  {
    title: "Reception & Walk-ins",
    path: "/manager/reception",
    icon: Contact,
  },
  {
    title: "Payments",
    path: "/manager/payments",
    icon: Invoice,
  },
  {
    title: "Notices & Feedback",
    path: "/manager/notices",
    icon: Speakerphone,
  },
  {
    title: "Reports & Analytics",
    path: "/manager/reports",
    icon: ReportAnalytics,
    section: "INSIGHTS",
  },
];

export default function ManagerSidebar() {
  return (
    <StaffSidebar
      menu={managerMenu}
      panelName="Manager Panel"
      roleLabel="Manager"
      ariaLabel="Manager sidebar"
    />
  );
}
