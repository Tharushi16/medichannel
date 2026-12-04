
import StaffLoginForm from "../../../../components/auth/StaffLoginForm";

export default function CashierLoginPage() {
  return (
    <StaffLoginForm
      role="CASHIER"
      title="Cashier"
      description="Sign in to manage patient payments and billing operations."
      dashboard="/cashier/dashboard"
    />
  );
}
