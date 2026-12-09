"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import ManagerSidebar from "../../../../components/layout/ManagerSidebar";
import ManagerTopbar from "../../../../components/layout/ManagerTopbar";
import StaffShell from "../../../../components/layout/StaffShell";
import ProtectedPageRefresh from "../../../../components/auth/ProtectedPageRefresh";

export default function ManagerPortalLayout({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  return (
    <StaffShell
      label="Manager"
      sidebar={<ManagerSidebar />}
      topbar={<ManagerTopbar onMenuClick={() => setDrawerOpen(true)} />}
      drawerOpen={drawerOpen}
      onCloseDrawer={() => setDrawerOpen(false)}
    >
      <ProtectedPageRefresh>{children}</ProtectedPageRefresh>
    </StaffShell>
  );
}
