"use client";

import { HomeAnalytics, Invoice } from "@deemlol/next-icons";
import { Plus } from "lucide-react";

import StaffSidebar from "./StaffSidebar";

export const cashierMenu = [
  {
    title: "Dashboard",
    path: "/cashier/dashboard",
    icon: HomeAnalytics,
    section: "MAIN MENU",
  },
  {
    title: "Record Payment",
    path: "/cashier/record-payment",
    icon: Plus,
    section: "PAYMENTS",
  },
  {
    title: "Payment Records",
    path: "/cashier/payment-records",
    icon: Invoice,
  },
];

export default function CashierSidebar() {
  return (
    <StaffSidebar
      menu={cashierMenu}
      panelName="Cashier Panel"
      roleLabel="Cashier"
      ariaLabel="Cashier sidebar"
    />
  );
}
