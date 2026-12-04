import StaffLoginForm from "../../../../components/auth/StaffLoginForm";

export default function PharmacyLoginPage() {
  return (
    <StaffLoginForm
      role="PHARMACY"
      title="Pharmacy"
      description="Sign in to manage prescriptions, medicines, and pharmacy operations."
      dashboard="/pharmacy/dashboard"
    />
  );
}