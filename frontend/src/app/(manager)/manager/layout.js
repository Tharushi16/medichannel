import ManagerSidebar from "../../../components/layout/ManagerSidebar";
import ManagerTopbar from "../../../components/layout/ManagerTopbar";
import ProtectedPageRefresh from "../../../components/auth/ProtectedPageRefresh";
import "./manager-layout.css";

export default function ManagerLayout({ children }) {
  return (
    <div className="manager-layout-shell">

      <ManagerSidebar />

      <main className="manager-layout-content">

        <ManagerTopbar />

        <ProtectedPageRefresh>
          {children}
        </ProtectedPageRefresh>

      </main>

    </div>
  );
}

