
import DoctorSidebar from "../../../components/layout/DoctorSidebar";
import ProtectedPageRefresh from "../../../components/auth/ProtectedPageRefresh";
import "./doctor-layout.css";

export default function DoctorLayout({ children }) {
  return (
    <div className="doctor-layout-shell">
      <DoctorSidebar />

      <main className="doctor-layout-content">
        <ProtectedPageRefresh>{children}</ProtectedPageRefresh>
      </main>
    </div>
  );
}
