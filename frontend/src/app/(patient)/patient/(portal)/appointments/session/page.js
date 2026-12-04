
import { redirect } from "next/navigation";

/** Redirects the old session-selection URL to the canonical booking flow. */
export default async function SessionSelectionRedirectPage({ searchParams }) {
  const params = await searchParams;
  const doctorId = params?.doctorId;

  const query = doctorId
    ? `?doctorId=${encodeURIComponent(
        Array.isArray(doctorId) ? doctorId[0] : doctorId
      )}`
    : "";

  redirect(`/patient/appointments/book_appointment${query}`);
}
