import { redirect } from "next/navigation";

/** Redirects the old session-selection URL to the canonical booking flow. */
export default async function SessionSelectionRedirectPage({ searchParams }) {
  const params = await searchParams;
  const query = params?.doctorId ? `?doctorId=${encodeURIComponent(params.doctorId)}` : "";
  redirect(`/patient/appointments/book_appointment${query}`);
}
