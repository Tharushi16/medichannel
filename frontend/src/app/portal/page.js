import { redirect } from "next/navigation";

/** Keeps the legacy portal URL compatible with the canonical patient dashboard. */
export default function PortalRedirectPage() {
  redirect("/patient/dashboard");
}
