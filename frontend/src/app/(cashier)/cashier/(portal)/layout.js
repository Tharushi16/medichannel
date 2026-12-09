"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import CashierSidebar from "../../../../components/layout/CashierSidebar";
import CashierTopbar from "../../../../components/layout/CashierTopbar";
import StaffShell from "../../../../components/layout/StaffShell";
import ProtectedPageRefresh from "../../../../components/auth/ProtectedPageRefresh";

export default function CashierDashboardLayout({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  return (
    <StaffShell
      label="Cashier"
      sidebar={<CashierSidebar />}
      topbar={<CashierTopbar onMenuClick={() => setDrawerOpen(true)} />}
      drawerOpen={drawerOpen}
      onCloseDrawer={() => setDrawerOpen(false)}
    >
      <ProtectedPageRefresh>{children}</ProtectedPageRefresh>
    </StaffShell>
  );
}
