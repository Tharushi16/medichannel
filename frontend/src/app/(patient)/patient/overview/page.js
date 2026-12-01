import { redirect } from "next/navigation";

/** Keeps old patient overview bookmarks working after the dashboard route was renamed. */
export default function PatientOverviewRedirectPage() {
  redirect("/patient/dashboard");
}
