
import "./admin-layout.css";

import AdminSidebar from "../../../../components/layout/AdminSidebar";
import AdminTopbar from "../../../../components/layout/AdminTopbar";
import ProtectedPageRefresh from "../../../../components/auth/ProtectedPageRefresh";
import { CurrentUserProvider } from "../../../../components/auth/CurrentUserProvider";
import "./admin-layout.css";
import "./audit-logs.css";

export default function AdminPortalLayout({ children }) {
  return (
    <CurrentUserProvider>
      <div className="admin-layout-shell">
        <AdminSidebar />

        <main className="admin-layout-content">
          <AdminTopbar />

          <ProtectedPageRefresh>
            {children}
          </ProtectedPageRefresh>
        </main>
      </div>
    </CurrentUserProvider>
  );
}
