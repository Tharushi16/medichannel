"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import DoctorSidebar from "../../../../components/layout/DoctorSidebar";
import DoctorTopbar from "../../../../components/layout/DoctorTopbar";
import StaffShell from "../../../../components/layout/StaffShell";
import ProtectedPageRefresh from "../../../../components/auth/ProtectedPageRefresh";
import "./doctor-layout.css";

export default function DoctorPortalLayout({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  return (
    <StaffShell
      label="Doctor"
      sidebar={<DoctorSidebar />}
      topbar={<DoctorTopbar onMenuClick={() => setDrawerOpen(true)} />}
      drawerOpen={drawerOpen}
      onCloseDrawer={() => setDrawerOpen(false)}
    >
      <ProtectedPageRefresh>{children}</ProtectedPageRefresh>
    </StaffShell>
  );
}
