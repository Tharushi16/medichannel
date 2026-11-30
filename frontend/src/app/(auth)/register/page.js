import { redirect } from "next/navigation";

export default function RegisterPage() {
  // Keep the public /register link compatible with the role-specific route.
  // There is only one CUSTOMER registration flow, so the two pages must not
  // drift into separate implementations.
  redirect("/patient/register");
}
