"use client";

import StaffTopbar from "./StaffTopbar";
import { doctorMenu } from "./DoctorSidebar";

export default function DoctorTopbar({ onMenuClick }) {
  return (
    <StaffTopbar
      menu={doctorMenu}
      panelName="Doctor Panel"
      roleLabel="Doctor"
      onMenuClick={onMenuClick}
    />
  );
}
