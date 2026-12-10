"use client";

import StaffTopbar from "./StaffTopbar";
import { managerMenu } from "./ManagerSidebar";

export default function ManagerTopbar({ onMenuClick }) {
  return (
    <StaffTopbar
      menu={managerMenu}
      panelName="Manager Panel"
      roleLabel="Manager"
      onMenuClick={onMenuClick}
    />
  );
}
