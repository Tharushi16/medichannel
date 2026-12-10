import { redirect } from "next/navigation";

/**
 * Keep the legacy consultation URL connected to the real patient consultation
 * workspace. The workspace loads the signed-in patient's own appointments and
 * enforces appointment ownership through the backend APIs.
 */
export default function ConsultationPage() {
  redirect("/patient/online_consult");
}