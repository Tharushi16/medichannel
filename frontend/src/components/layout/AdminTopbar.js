"use client";

import StaffTopbar from "./StaffTopbar";
import { adminMenu } from "./AdminSidebar";

export default function AdminTopbar({ onMenuClick }) {
  return (
    <StaffTopbar
      menu={adminMenu}
      panelName="Admin Panel"
      roleLabel="Administrator"
      onMenuClick={onMenuClick}
    />
  );
}
