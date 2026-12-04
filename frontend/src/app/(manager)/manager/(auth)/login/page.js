import StaffLoginForm from "../../../../../components/auth/StaffLoginForm";

export default function ManagerLoginPage() {
  return (
    <StaffLoginForm
      role="MANAGER"
      title="Manager"
      description="Sign in to manage hospital operations, appointments, and staff activities."
      dashboard="/manager/dashboard"
    />
  );
}