import { z } from "zod";

// Written to work on both Zod v3 and v4. The `message` option, `.email()`, and
// string issue codes are supported in both.

/* ---------- Shared rules: change a rule here and every form picks it up ---------- */

const SRI_LANKA_MOBILE = /^07[0-9]{8}$/;
const SRI_LANKA_NIC = /^(?:[0-9]{9}[vVxX]|[0-9]{12})$/;

const phoneSchema = z
  .string()
  .trim()
  .regex(SRI_LANKA_MOBILE, "Enter a phone number in 07XXXXXXXX format.");

const emailSchema = z
  .string()
  .trim()
  .min(1, "Email address is required.")
  .max(254, "Email address cannot exceed 254 characters.")
  .email("Enter a valid email address.");

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password cannot exceed 72 characters.")
  .regex(/[A-Za-z]/, "Password must contain a letter.")
  .regex(/\d/, "Password must contain a number.")
  .regex(/[^A-Za-z0-9]/, "Password must contain a symbol.");

const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const personNameSchema = (label) =>
  z
    .string()
    .trim()
    .min(3, `Enter the ${label}'s full name.`)
    .max(150, `${capitalise(label)} name cannot exceed 150 characters.`);

const requiredSelect = (message) => z.string().min(1, message);

/* ---------- Forms ---------- */

export const registrationSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(3, "Enter at least 3 characters for your full name.")
      .max(150, "Full name cannot exceed 150 characters."),
    nic: z.string().trim().regex(SRI_LANKA_NIC, "Enter a valid Sri Lankan NIC."),
    gender: z.enum(["Male", "Female", "Other"], { message: "Select a valid gender." }),
    email: emailSchema,
    phoneNumber: phoneSchema,
    dateOfBirth: z.string().refine((value) => {
      if (!value) return false;
      const selected = new Date(`${value}T00:00:00`);
      return !Number.isNaN(selected.getTime()) && selected < new Date();
    }, "Date of birth must be in the past."),
    address: z
      .string()
      .trim()
      .min(5, "Enter a complete street address and city.")
      .max(500, "Address cannot exceed 500 characters."),
    timeZone: z
      .string()
      .trim()
      .min(1, "Select your timezone.")
      .max(64, "Timezone cannot exceed 64 characters."),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Password is required.")
    .max(72, "Password cannot exceed 72 characters."),
});

export const appointmentReasonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Reason for visit is required.")
    .max(2000, "Reason for visit cannot exceed 2,000 characters."),
});

export const specialisationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Specialisation name is required.")
    .max(100, "Specialisation name cannot exceed 100 characters."),
  description: z
    .string()
    .max(5000, "Description cannot exceed 5,000 characters.")
    .optional()
    .or(z.literal("")),
});

export const roomSchema = z.object({
  roomName: z
    .string()
    .trim()
    .min(1, "Room name is required.")
    .max(100, "Room name cannot exceed 100 characters."),
  location: z
    .string()
    .max(150, "Room location cannot exceed 150 characters.")
    .optional()
    .or(z.literal("")),
});

export const sessionFormSchema = z
  .object({
    date: z.string().min(1, "Session date is required."),
    startTime: z.string().min(1, "Start time is required."),
    endTime: z.string().min(1, "End time is required."),
    doctor: requiredSelect("Select a doctor."),
    specialisation: requiredSelect("Select a specialisation."),
    room: requiredSelect("Select a room."),
  })
  .superRefine((values, context) => {
    // Browser-local check for quick feedback only. The backend makes the final call.
    const selectedDate = new Date(`${values.date}T${values.startTime || "00:00"}`);
    if (Number.isNaN(selectedDate.getTime()) || selectedDate < new Date()) {
      context.addIssue({
        code: "custom",
        path: ["date"],
        message: "Choose a future session date and time.",
      });
    }

    if (values.startTime && values.endTime && values.endTime <= values.startTime) {
      context.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "End time must be later than start time.",
      });
    }
  });

export const doctorFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Enter the doctor's full name.")
    .max(150, "Doctor name cannot exceed 150 characters."),
  email: emailSchema,
  phone: phoneSchema,
  specialization: requiredSelect("Select a specialisation."),
});

export const walkInSchema = z.object({
  patient: personNameSchema("patient"),
  phone: phoneSchema,
  doctor: requiredSelect("Select a doctor."),
  specialisation: requiredSelect("Select a specialisation."),
  date: z.string().min(1, "Select an appointment date."),
  time: z.string().min(1, "Select an appointment time."),
});

export const receptionWalkInSchema = z.object({
  patient: personNameSchema("patient"),
  phone: phoneSchema,
  doctor: requiredSelect("Select a doctor."),
  time: z.string().min(1, "Select an arrival time."),
});

export const paymentFormSchema = z.object({
  appointmentId: z
    .string()
    .trim()
    .min(1, "Appointment ID is required.")
    .max(50, "Appointment ID cannot exceed 50 characters."),
  patient: personNameSchema("patient"),
  amount: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, "Enter an amount with at most two decimal places.")
    .refine((value) => Number(value) > 0, "Payment amount must be greater than zero."),
  date: z.string().min(1, "Select a payment date."),
});

export const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(1, "Please enter feedback before submitting.")
    .max(2000, "Feedback cannot exceed 2,000 characters."),
});

const medicationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Medication name is required.")
    .max(500, "Medication name cannot exceed 500 characters."),
  dosage: z
    .string()
    .trim()
    .min(1, "Dosage is required.")
    .max(200, "Dosage cannot exceed 200 characters."),
  frequency: z
    .string()
    .trim()
    .min(1, "Frequency is required.")
    .max(200, "Frequency cannot exceed 200 characters."),
  duration: z
    .string()
    .trim()
    .min(1, "Duration is required.")
    .max(200, "Duration cannot exceed 200 characters."),
});

const consultationBase = z.object({
  patient: requiredSelect("Select a patient."),
  reason: z
    .string()
    .trim()
    .min(1, "Reason for visit is required.")
    .max(2000, "Reason cannot exceed 2,000 characters."),
  diagnosis: z
    .string()
    .trim()
    .min(1, "Diagnosis is required.")
    .max(5000, "Diagnosis cannot exceed 5,000 characters."),
  notes: z
    .string()
    .trim()
    .min(1, "Consultation notes are required.")
    .max(10000, "Notes cannot exceed 10,000 characters."),
  medications: z.array(medicationSchema).optional(),
  noMedication: z.boolean().optional(),
  instructions: z
    .string()
    .max(5000, "Instructions cannot exceed 5,000 characters.")
    .optional(),
});

// When "no medication" is selected, drop any leftover medication rows before
// validating, so stale or incomplete rows can't block the save or reach the API.
export const consultationSchema = z.preprocess(
  (input) => (input && input.noMedication ? { ...input, medications: [] } : input),
  consultationBase.superRefine((values, context) => {
    if (values.noMedication) return;
    if (!values.medications || values.medications.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["medications"],
        message: "Add at least one medication or select consultation only.",
      });
    }
  })
);

export const staffAccountSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Staff name is required.")
    .max(150, "Staff name cannot exceed 150 characters."),
  email: emailSchema,
  role: z.enum(["DOCTOR", "MANAGER", "CASHIER", "PHARMACY"], {
    message: "Select a valid staff role.",
  }),
  temporaryPassword: passwordSchema,
});

export const resetPasswordSchema = z
  .object({
    temporaryPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm the new password."),
  })
  .refine((values) => values.temporaryPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

/* ---------- Helpers ---------- */

/** Maps each top-level field to its first error message. */
export function toFieldErrors(result) {
  if (result.success) return {};

  return result.error.issues.reduce((errors, issue) => {
    const field = issue.path[0];
    if (field !== undefined && !errors[field]) errors[field] = issue.message;
    return errors;
  }, {});
}

/** Validates values against a schema and returns field-level error messages. */
export function validateForm(schema, values) {
  return toFieldErrors(schema.safeParse(values));
}