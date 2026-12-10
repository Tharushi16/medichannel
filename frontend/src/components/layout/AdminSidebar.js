"use client";

import {
  ContactRound as User,
  FileReport,
  HomeAnalytics,
} from "@deemlol/next-icons";

import StaffSidebar from "./StaffSidebar";

export const adminMenu = [
  {
    title: "Dashboard",
    path: "/admin/dashboard",
    icon: HomeAnalytics,
    section: "MAIN MENU",
  },
  {
    title: "User Management",
    path: "/admin/users",
    icon: User,
    section: "ADMINISTRATION",
  },
  {
    title: "Audit Logs",
    path: "/admin/audit-logs",
    icon: FileReport,
    section: "SYSTEM",
  },
];

export default function AdminSidebar() {
  return (
    <StaffSidebar
      menu={adminMenu}
      panelName="Admin Panel"
      roleLabel="Administrator"
      ariaLabel="Admin sidebar"
    />
  );
}
