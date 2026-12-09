"use client";

import StaffTopbar from "./StaffTopbar";
import { cashierMenu } from "./CashierSidebar";

export default function CashierTopbar({ onMenuClick }) {
  return (
    <StaffTopbar
      menu={cashierMenu}
      panelName="Cashier Panel"
      roleLabel="Cashier"
      onMenuClick={onMenuClick}
    />
  );
}
