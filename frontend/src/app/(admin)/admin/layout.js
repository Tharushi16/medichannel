
import AdminSidebar from "../../../components/layout/AdminSidebar";
import ProtectedPageRefresh from "../../../components/auth/ProtectedPageRefresh";
import "./admin-layout.css";

export default function AdminLayout({ children }) {
  return (
    <div className="admin-layout-shell">
      <AdminSidebar />

      <main className="admin-layout-content">
        <ProtectedPageRefresh>{children}</ProtectedPageRefresh>
      </main>
    </div>
  );
}
