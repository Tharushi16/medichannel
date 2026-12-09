"use client";

import StaffTopbar from "./StaffTopbar";
import { pharmacyMenu } from "./PharmacySidebar";

export default function PharmacyTopbar({ onMenuClick }) {
  return (
    <StaffTopbar
      menu={pharmacyMenu}
      panelName="Pharmacy Panel"
      roleLabel="Pharmacy"
      onMenuClick={onMenuClick}
    />
  );
}
