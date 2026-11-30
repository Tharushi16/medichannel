
import ManagerSidebar from "../../../components/layout/ManagerSidebar";
import ProtectedPageRefresh from "../../../components/auth/ProtectedPageRefresh";
import "./manager-layout.css";

export default function ManagerLayout({ children }) {
  return (
    <div className="manager-layout-shell">
      <ManagerSidebar />

      <main className="manager-layout-content">
        <ProtectedPageRefresh>{children}</ProtectedPageRefresh>
      </main>
    </div>
  );
}
