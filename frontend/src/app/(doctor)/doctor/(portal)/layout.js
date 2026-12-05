import DoctorSidebar from "../../../../components/layout/DoctorSidebar";
import DoctorTopbar from "../../../../components/layout/DoctorTopbar";
import ProtectedPageRefresh from "../../../../components/auth/ProtectedPageRefresh";
import "./doctor-layout.css";

export default function DoctorPortalLayout({ children }) {
  return (
    <div className="doctor-layout-shell">
      <DoctorSidebar />

      <main className="doctor-layout-content">
        <DoctorTopbar />

        <ProtectedPageRefresh>
          {children}
        </ProtectedPageRefresh>
      </main>
    </div>
  );
}