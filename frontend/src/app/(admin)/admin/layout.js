import AdminSidebar from "../../../components/layout/AdminSidebar";
import AdminTopbar from "../../../components/layout/AdminTopbar";
import ProtectedPageRefresh from "../../../components/auth/ProtectedPageRefresh";
import "./admin-layout.css";

export default function AdminLayout({ children }) {
  return (
    <div className="admin-layout-shell">

      <AdminSidebar />

      <main className="admin-layout-content">

        <AdminTopbar />

        <ProtectedPageRefresh>
          {children}
        </ProtectedPageRefresh>

      </main>

    </div>
  );
}

