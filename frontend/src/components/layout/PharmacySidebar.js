"use client";

import { HomeAnalytics } from "@deemlol/next-icons";
import { Check, Clock } from "lucide-react";

import StaffSidebar from "./StaffSidebar";

export const pharmacyMenu = [
  {
    title: "Dashboard",
    path: "/pharmacy/dashboard",
    icon: HomeAnalytics,
    section: "MAIN MENU",
  },
  {
    title: "Pending Prescriptions",
    path: "/pharmacy/pending-prescriptions",
    icon: Clock,
    section: "PRESCRIPTIONS",
  },
  {
    title: "Dispensed Prescriptions",
    path: "/pharmacy/dispensed-prescriptions",
    icon: Check,
  },
];

export default function PharmacySidebar() {
  return (
    <StaffSidebar
      menu={pharmacyMenu}
      panelName="Pharmacy Panel"
      roleLabel="Pharmacy"
      ariaLabel="Pharmacy sidebar"
    />
  );
}
