/** Formats an API timestamp consistently in the hospital's local timezone. */
export function formatPatientDate(value, options = {}, timeZone) {
  if (!value) return "—";
  const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  return new Intl.DateTimeFormat("en-LK", { timeZone: timeZone || browserZone, ...options }).format(new Date(value));
}

/** Combines appointment, session, and public doctor records without exposing medical ciphertext. */
export function decoratePatientAppointment(appointment, sessions, doctors, specialisations = []) {
  const session = sessions.find((item) => item.id === appointment.sessionId);
  const doctor = session ? doctors.find((item) => item.id === session.doctorId) : null;
  const specialisation = doctor ? specialisations.find((item) => item.id === doctor.specialisationId) : null;
  return { ...appointment, session, doctor, specialisation };
}

/** Converts backend enum values into readable labels while retaining the original value for logic. */
export function readableStatus(value) {
  return String(value || "").replaceAll("_", " ").toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase()) || "Unknown";
}
