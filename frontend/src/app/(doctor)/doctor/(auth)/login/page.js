import StaffLoginForm from "../../../../../components/auth/StaffLoginForm";

export default function DoctorLoginPage() {
  return (
    <StaffLoginForm
      role="DOCTOR"
      title="Doctor"
      description="Sign in to manage patient appointments, consultations, and medical records."
      dashboard="/doctor/dashboard"
    />
  );
}