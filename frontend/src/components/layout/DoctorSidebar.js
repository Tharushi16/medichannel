"use client";

import {
  BriefcaseMedical,
  CalendarStats,
  ContactRound,
  HomeAnalytics,
  Monitor,
} from "@deemlol/next-icons";

import StaffSidebar from "./StaffSidebar";

export const doctorMenu = [
  {
    title: "Dashboard",
    path: "/doctor/dashboard",
    icon: HomeAnalytics,
    section: "MAIN MENU",
  },
  {
    title: "My Sessions",
    path: "/doctor/sessions",
    icon: CalendarStats,
    section: "SCHEDULE",
  },
  {
    title: "Patient List",
    path: "/doctor/patients",
    icon: ContactRound,
    section: "PATIENT CARE",
  },
  {
    title: "Consultations",
    path: "/doctor/consultations",
    icon: BriefcaseMedical,
  },
  {
    title: "Online Consultations",
    path: "/doctor/online-consultations",
    icon: Monitor,
  },
];

export default function DoctorSidebar() {
  return (
    <StaffSidebar
      menu={doctorMenu}
      panelName="Doctor Panel"
      roleLabel="Doctor"
      ariaLabel="Doctor sidebar"
    />
  );
}
