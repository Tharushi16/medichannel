import StaffLoginForm from "../../../../../components/auth/StaffLoginForm";

export default function AdminLoginPage() {
  return (
    <StaffLoginForm
      role="ADMIN"
      title="Admin"
      description="Sign in to manage hospital operations, users, staff, and system settings."
      dashboard="/admin/dashboard"
    />
  );
}