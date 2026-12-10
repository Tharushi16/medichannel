"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import AdminSidebar from "../../../../components/layout/AdminSidebar";
import AdminTopbar from "../../../../components/layout/AdminTopbar";
import StaffShell from "../../../../components/layout/StaffShell";
import ProtectedPageRefresh from "../../../../components/auth/ProtectedPageRefresh";

export default function AdminPortalLayout({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  return (
    <StaffShell
      label="Admin"
      sidebar={<AdminSidebar />}
      topbar={<AdminTopbar onMenuClick={() => setDrawerOpen(true)} />}
      drawerOpen={drawerOpen}
      onCloseDrawer={() => setDrawerOpen(false)}
    >
      <ProtectedPageRefresh>{children}</ProtectedPageRefresh>
    </StaffShell>
  );
}
