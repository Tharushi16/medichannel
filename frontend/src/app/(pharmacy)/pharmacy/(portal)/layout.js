"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import PharmacySidebar from "../../../../components/layout/PharmacySidebar";
import PharmacyTopbar from "../../../../components/layout/PharmacyTopbar";
import StaffShell from "../../../../components/layout/StaffShell";
import ProtectedPageRefresh from "../../../../components/auth/ProtectedPageRefresh";

export default function PharmacyDashboardLayout({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  return (
    <StaffShell
      label="Pharmacy"
      sidebar={<PharmacySidebar />}
      topbar={<PharmacyTopbar onMenuClick={() => setDrawerOpen(true)} />}
      drawerOpen={drawerOpen}
      onCloseDrawer={() => setDrawerOpen(false)}
    >
      <ProtectedPageRefresh>{children}</ProtectedPageRefresh>
    </StaffShell>
  );
}
