import { z } from "zod";

function sriLankaNow() {
  // Keep browser-side session checks aligned with the backend's Asia/Colombo
  // business timezone even when a manager is travelling or using UTC.
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date()).reduce((values, part) => {
    if (part.type !== "literal") values[part.type] = part.value;
    return values;
  }, {});

  return new Date(`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:00`);
}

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

export const registrationSchema = z.object({
  fullName: z.string().trim().min(3, "Enter at least 3 characters for your full name.").max(150, "Full name cannot exceed 150 characters."),
  nic: z.string().trim().regex(/^(?:[0-9]{9}[vVxX]|[0-9]{12})$/, "Enter a valid Sri Lankan NIC."),
  gender: z.enum(["Male", "Female", "Other"], { errorMap: () => ({ message: "Select a valid gender." }) }),
  email: emailSchema,
  phoneNumber: z.string().trim().regex(/^07[0-9]{8}$/, "Enter a phone number in 07XXXXXXXX format."),
  dateOfBirth: z.string().refine((value) => {
    if (!value) return false;
    const selected = new Date(`${value}T00:00:00`);
    return !Number.isNaN(selected.getTime()) && selected < new Date();
  }, "Date of birth must be in the past."),
  address: z.string().trim().min(5, "Enter a complete street address and city.").max(500, "Address cannot exceed 500 characters."),
  password: passwordSchema,
  confirmPassword: z.string().min(1, "Confirm your password.")
}).refine((values) => values.password === values.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match."
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required.").max(72, "Password cannot exceed 72 characters.")
});

export const appointmentReasonSchema = z.object({
  reason: z.string().trim().min(1, "Reason for visit is required.").max(2000, "Reason for visit cannot exceed 2,000 characters.")
});

export const specialisationSchema = z.object({
  name: z.string().trim().min(1, "Specialisation name is required.").max(100, "Specialisation name cannot exceed 100 characters."),
  description: z.string().max(5000, "Description cannot exceed 5,000 characters.").optional().or(z.literal(""))
});

export const roomSchema = z.object({
  roomName: z.string().trim().min(1, "Room name is required.").max(100, "Room name cannot exceed 100 characters."),
  location: z.string().max(150, "Room location cannot exceed 150 characters.").optional().or(z.literal(""))
});

export const sessionFormSchema = z.object({
  date: z.string().min(1, "Session date is required."),
  startTime: z.string().min(1, "Start time is required."),
  endTime: z.string().min(1, "End time is required."),
  doctor: z.string().min(1, "Select a doctor."),
  specialisation: z.string().min(1, "Select a specialisation."),
  room: z.string().min(1, "Select a room.")
}).superRefine((values, context) => {
  const today = sriLankaNow();
  const selectedDate = new Date(`${values.date}T${values.startTime || "00:00"}`);

  if (Number.isNaN(selectedDate.getTime()) || selectedDate < today) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["date"], message: "Choose a future session date and time." });
  }

  if (values.startTime && values.endTime && values.endTime <= values.startTime) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["endTime"], message: "End time must be later than start time." });
  }
});

export const doctorFormSchema = z.object({
  name: z.string().trim().min(3, "Enter the doctor's full name.").max(150, "Doctor name cannot exceed 150 characters."),
  email: emailSchema,
  phone: z.string().trim().regex(/^07[0-9]{8}$/, "Enter a phone number in 07XXXXXXXX format."),
  specialization: z.string().min(1, "Select a specialisation.")
});

export const walkInSchema = z.object({
  patient: z.string().trim().min(3, "Enter the patient's full name.").max(150, "Patient name cannot exceed 150 characters."),
  phone: z.string().trim().regex(/^07[0-9]{8}$/, "Enter a phone number in 07XXXXXXXX format."),
  doctor: z.string().min(1, "Select a doctor."),
  specialisation: z.string().min(1, "Select a specialisation."),
  date: z.string().min(1, "Select an appointment date."),
  time: z.string().min(1, "Select an appointment time.")
});

export const receptionWalkInSchema = z.object({
  patient: z.string().trim().min(3, "Enter the patient's full name.").max(150, "Patient name cannot exceed 150 characters."),
  phone: z.string().trim().regex(/^07[0-9]{8}$/, "Enter a phone number in 07XXXXXXXX format."),
  doctor: z.string().min(1, "Select a doctor."),
  time: z.string().min(1, "Select an arrival time.")
});

export const paymentFormSchema = z.object({
  appointmentId: z.string().trim().min(1, "Appointment ID is required.").max(50, "Appointment ID cannot exceed 50 characters."),
  patient: z.string().trim().min(3, "Enter the patient's full name.").max(150, "Patient name cannot exceed 150 characters."),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter an amount with at most two decimal places.").refine((value) => Number(value) > 0, "Payment amount must be greater than zero."),
  date: z.string().min(1, "Select a payment date.")
});

export const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(1, "Please enter feedback before submitting.").max(2000, "Feedback cannot exceed 2,000 characters.")
});

export const consultationSchema = z.object({
  patient: z.string().min(1, "Select a patient."),
  reason: z.string().trim().min(1, "Reason for visit is required.").max(2000, "Reason cannot exceed 2,000 characters."),
  diagnosis: z.string().trim().min(1, "Diagnosis is required.").max(5000, "Diagnosis cannot exceed 5,000 characters."),
  notes: z.string().trim().min(1, "Consultation notes are required.").max(10000, "Notes cannot exceed 10,000 characters."),
  medication: z.string().trim().min(1, "Medication name is required.").max(500, "Medication name cannot exceed 500 characters."),
  dosage: z.string().trim().min(1, "Dosage is required.").max(200, "Dosage cannot exceed 200 characters."),
  frequency: z.string().trim().min(1, "Frequency is required.").max(200, "Frequency cannot exceed 200 characters."),
  duration: z.string().trim().min(1, "Duration is required.").max(200, "Duration cannot exceed 200 characters."),
  instructions: z.string().max(5000, "Instructions cannot exceed 5,000 characters.").optional()
});

export const staffAccountSchema = z.object({
  fullName: z.string().trim().min(1, "Staff name is required.").max(150, "Staff name cannot exceed 150 characters."),
  email: emailSchema,
  role: z.enum(["DOCTOR", "MANAGER"], { errorMap: () => ({ message: "Select Doctor or Manager." }) }),
  temporaryPassword: passwordSchema
});

export const resetPasswordSchema = z.object({
  temporaryPassword: passwordSchema,
  confirmPassword: z.string().min(1, "Confirm the new password.")
}).refine((values) => values.temporaryPassword === values.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match."
});

export function toFieldErrors(result) {
  if (result.success) return {};

  return result.error.issues.reduce((errors, issue) => {
    const field = issue.path[0];
    if (field && !errors[field]) errors[field] = issue.message;
    return errors;
  }, {});
}

// This helper keeps field-level validation consistent without exposing Zod
// internals to every page component.
export function validateForm(schema, values) {
  return toFieldErrors(schema.safeParse(values));
}
