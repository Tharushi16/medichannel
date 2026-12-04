const FALLBACK = "—";

function browserTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

/** Returns the requested zone if Intl accepts it, otherwise the browser's zone. */
function resolveTimeZone(timeZone) {
  if (!timeZone) return browserTimeZone();
  try {
    // Throws a RangeError for unknown zone names.
    new Intl.DateTimeFormat("en-LK", { timeZone });
    return timeZone;
  } catch {
    return browserTimeZone();
  }
}

function toDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formats a canonical UTC API timestamp in the logged-in user's timezone. */
export function formatPatientDate(value, options = {}, timeZone) {
  const date = toDate(value);
  if (!date) return FALLBACK;
  return new Intl.DateTimeFormat("en-LK", {
    ...options,
    timeZone: resolveTimeZone(timeZone),
  }).format(date);
}

/** Calendar day in a zone, used to decide whether two instants share a date. */
function dayKey(date, timeZone) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Formats a session slot from its canonical UTC instants for patient display. */
export function formatSessionRange(session, timeZone) {
  if (!session) return FALLBACK;

  if (session.startAt) {
    const zone = resolveTimeZone(timeZone);
    const start = toDate(session.startAt);
    if (!start) return FALLBACK;

    const startText = formatPatientDate(
      start,
      { dateStyle: "medium", timeStyle: "short" },
      zone
    );

    const end = toDate(session.endAt);
    if (!end) return startText;

    // Include the end date when the session crosses midnight, so the end time
    // doesn't look earlier than the start.
    const sameDay = dayKey(start, zone) === dayKey(end, zone);
    const endText = formatPatientDate(
      end,
      sameDay ? { timeStyle: "short" } : { dateStyle: "medium", timeStyle: "short" },
      zone
    );

    return `${startText}–${endText}`;
  }

  return `${session.sessionDate || FALLBACK} · ${session.startTime || FALLBACK}–${session.endTime || FALLBACK}`;
}

function indexById(list = []) {
  return new Map(list.map((item) => [item.id, item]));
}

/**
 * Joins appointments with their session, doctor and specialisation.
 * Builds lookup maps once, so cost stays linear for long lists.
 */
export function decorateAppointments(appointments = [], sessions = [], doctors = [], specialisations = []) {
  const sessionById = indexById(sessions);
  const doctorById = indexById(doctors);
  const specialisationById = indexById(specialisations);

  return appointments.map((appointment) => {
    const session = sessionById.get(appointment.sessionId) ?? null;
    const doctor = session ? doctorById.get(session.doctorId) ?? null : null;
    const specialisation = doctor
      ? specialisationById.get(doctor.specialisationId) ?? null
      : null;

    return { ...appointment, session, doctor, specialisation };
  });
}

/** Single-appointment version of decorateAppointments. Use the list version for many records. */
export function decoratePatientAppointment(appointment, sessions, doctors, specialisations) {
  return decorateAppointments([appointment], sessions, doctors, specialisations)[0];
}

/** Converts backend enum values into readable labels. */
export function readableStatus(value) {
  const text = String(value ?? "").trim();
  if (!text) return "Unknown";

  return text
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}