
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "../../../../../components/auth/CurrentUserProvider";
import {
  registrationSchema,
  validateForm,
} from "../../../../../lib/validation/schemas";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2";

const LABEL =
  "mb-2 block text-[11px] font-bold uppercase tracking-wider text-brand-700";

const COMMON_TIME_ZONES = [
  "Asia/Colombo",
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Los_Angeles",
  "Australia/Sydney",
  "UTC",
];

function validateRegistrationForm(values) {
  return validateForm(registrationSchema, values);
}

function controlClass(invalid) {
  return `w-full rounded-xl border bg-surface px-4 py-2.5 text-sm text-brand-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 focus:ring-brand-400/40 ${
    invalid
      ? "border-rose-400 bg-rose-50/30 focus:border-rose-500"
      : "border-brand-200 focus:border-brand-600"
  }`;
}

// Links each input to its error message for screen readers.
function a11y(id, error) {
  return {
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
  };
}

function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>

      {children}

      {error ? (
        <p
          id={`${id}-error`}
          className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600"
        >
          <span aria-hidden="true">•</span>
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export default function PatientRegistrationPage() {
  const router = useRouter();
  const { refreshUser, clearUser } = useCurrentUser();

  const [formValues, setFormValues] = useState({
    fullName: "",
    nic: "",
    gender: "",
    email: "",
    phoneNumber: "",
    dateOfBirth: "",
    address: "",
    timeZone: "UTC",
    password: "",
    confirmPassword: "",
  });

  const [timeZoneOptions, setTimeZoneOptions] =
    useState(COMMON_TIME_ZONES);

  useEffect(() => {
    // Prefer the browser's IANA timezone while keeping
    // the fallback list selectable.
    const browserZone =
      Intl.DateTimeFormat().resolvedOptions().timeZone;

    if (browserZone) {
      setFormValues((current) => ({
        ...current,
        timeZone: browserZone,
      }));

      setTimeZoneOptions((current) =>
        current.includes(browserZone)
          ? current
          : [browserZone, ...current]
      );
    }
  }, []);

  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field, value) => {
    const nextValues = {
      ...formValues,
      [field]: value,
    };

    setFormValues(nextValues);
    setServerError("");

    if (
      touched[field] ||
      (field === "password" && touched.confirmPassword)
    ) {
      setFieldErrors(
        validateRegistrationForm(nextValues)
      );
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({
      ...prev,
      [field]: true,
    }));

    setFieldErrors(
      validateRegistrationForm(formValues)
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    setTouched({
      fullName: true,
      nic: true,
      gender: true,
      email: true,
      phoneNumber: true,
      dateOfBirth: true,
      address: true,
      timeZone: true,
      password: true,
      confirmPassword: true,
    });

    const errors =
      validateRegistrationForm(formValues);

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          fullName: formValues.fullName,
          nic: formValues.nic,
          gender: formValues.gender,
          phone: formValues.phoneNumber,
          dateOfBirth: formValues.dateOfBirth,
          email: formValues.email,
          address: formValues.address,
          timeZone: formValues.timeZone,
          password: formValues.password,
        }),
        cache: "no-store",
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Registration failed."
        );
      }

      // Registration must return a CUSTOMER account.
      if (data.user?.role !== "CUSTOMER") {
        clearUser();

        setServerError(
          "Registration completed, but the returned account role is invalid. Please sign in using the patient login page."
        );

        return;
      }

      // Verify the newly created session through /api/auth/me.
      const currentUser = await refreshUser();

      if (
        !currentUser ||
        currentUser.role !== "CUSTOMER"
      ) {
        clearUser();

        setServerError(
          "Your account was created, but your session could not be verified. Please sign in using the patient login page."
        );

        return;
      }

      // Session verified. Navigate to the patient dashboard.
      router.replace("/patient/dashboard");
      router.refresh();
    } catch (err) {
      setServerError(
        err.message ||
          "Unable to complete registration. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const errorCount = Object.keys(fieldErrors).filter(
    (key) => touched[key]
  ).length;

  // Shows an error only after the user has touched the field.
  const errorFor = (field) =>
    touched[field] ? fieldErrors[field] : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-page text-brand-900">
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-brand-100 bg-surface shadow-lg">
          {/* Tabs */}
          <div className="grid grid-cols-2 border-b border-brand-100 bg-page">
            <Link
              href="/patient/login"
              className={`flex items-center justify-center gap-2 border-b-2 border-transparent px-4 py-4 text-xs font-bold text-slate-500 transition hover:text-brand-800 sm:text-sm ${FOCUS}`}
            >
              <svg
                className="h-4 w-4 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2-2h-4M10 17l5-5-5-5M15 12H3"
                />
              </svg>

              <span>Patient Login</span>
            </Link>

            <div
              aria-current="page"
              className="flex items-center justify-center gap-2 border-b-2 border-brand-600 bg-surface px-4 py-4 text-xs font-bold text-brand-700 sm:text-sm"
            >
              <svg
                className="h-4 w-4 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zm10-3v6m3-3h-6"
                />
              </svg>

              <span>New Patient Registration</span>
            </div>
          </div>

          {/* Form */}
          <div className="p-6 sm:p-8">
            <h1 className="text-2xl font-extrabold tracking-tight text-brand-900">
              Create Patient Account
            </h1>

            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Register once for seamless hospital channelling and digital health records.
            </p>

            {(serverError || errorCount > 0) && (
              <div
                role="alert"
                className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-xs text-rose-800"
              >
                <p className="font-bold text-rose-900">
                  {serverError
                    ? "Registration error"
                    : `Please fix ${errorCount} validation ${
                        errorCount === 1 ? "issue" : "issues"
                      } below.`}
                </p>

                {serverError && (
                  <p className="mt-1 text-rose-700">
                    {serverError}
                  </p>
                )}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-6 space-y-4"
            >
              <Field
                id="reg-full-name"
                label="Full name *"
                error={errorFor("fullName")}
              >
                <input
                  id="reg-full-name"
                  type="text"
                  value={formValues.fullName}
                  onBlur={() => handleBlur("fullName")}
                  onChange={(e) =>
                    handleChange("fullName", e.target.value)
                  }
                  placeholder="e.g., Dilshan Perera"
                  className={controlClass(
                    Boolean(errorFor("fullName"))
                  )}
                  {...a11y(
                    "reg-full-name",
                    errorFor("fullName")
                  )}
                />
              </Field>

              <Field
                id="reg-nic"
                label="NIC *"
                error={errorFor("nic")}
              >
                <input
                  id="reg-nic"
                  type="text"
                  value={formValues.nic}
                  onBlur={() => handleBlur("nic")}
                  onChange={(e) =>
                    handleChange("nic", e.target.value)
                  }
                  placeholder="e.g., 901234567V"
                  className={controlClass(
                    Boolean(errorFor("nic"))
                  )}
                  {...a11y("reg-nic", errorFor("nic"))}
                />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  id="reg-email"
                  label="Email *"
                  error={errorFor("email")}
                >
                  <input
                    id="reg-email"
                    type="email"
                    value={formValues.email}
                    onBlur={() => handleBlur("email")}
                    onChange={(e) =>
                      handleChange("email", e.target.value)
                    }
                    placeholder="dilshan@example.com"
                    className={controlClass(
                      Boolean(errorFor("email"))
                    )}
                    {...a11y(
                      "reg-email",
                      errorFor("email")
                    )}
                  />
                </Field>

                <Field
                  id="reg-phone"
                  label="Phone number *"
                  error={errorFor("phoneNumber")}
                >
                  <input
                    id="reg-phone"
                    type="tel"
                    value={formValues.phoneNumber}
                    onBlur={() => handleBlur("phoneNumber")}
                    onChange={(e) =>
                      handleChange("phoneNumber", e.target.value)
                    }
                    placeholder="0712345678"
                    className={controlClass(
                      Boolean(errorFor("phoneNumber"))
                    )}
                    {...a11y(
                      "reg-phone",
                      errorFor("phoneNumber")
                    )}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  id="reg-dob"
                  label="Date of birth *"
                  error={errorFor("dateOfBirth")}
                >
                  <input
                    id="reg-dob"
                    type="date"
                    value={formValues.dateOfBirth}
                    onBlur={() => handleBlur("dateOfBirth")}
                    onChange={(e) =>
                      handleChange("dateOfBirth", e.target.value)
                    }
                    className={controlClass(
                      Boolean(errorFor("dateOfBirth"))
                    )}
                    {...a11y(
                      "reg-dob",
                      errorFor("dateOfBirth")
                    )}
                  />
                </Field>

                <Field
                  id="reg-gender"
                  label="Gender *"
                  error={errorFor("gender")}
                >
                  <select
                    id="reg-gender"
                    value={formValues.gender}
                    onBlur={() => handleBlur("gender")}
                    onChange={(e) =>
                      handleChange("gender", e.target.value)
                    }
                    className={controlClass(
                      Boolean(errorFor("gender"))
                    )}
                    {...a11y(
                      "reg-gender",
                      errorFor("gender")
                    )}
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </Field>
              </div>

              <Field
                id="reg-address"
                label="Address *"
                error={errorFor("address")}
              >
                <input
                  id="reg-address"
                  type="text"
                  value={formValues.address}
                  onBlur={() => handleBlur("address")}
                  onChange={(e) =>
                    handleChange("address", e.target.value)
                  }
                  placeholder="Street address, City"
                  className={controlClass(
                    Boolean(errorFor("address"))
                  )}
                  {...a11y(
                    "reg-address",
                    errorFor("address")
                  )}
                />
              </Field>

              <Field
                id="reg-time-zone"
                label="Timezone *"
                error={errorFor("timeZone")}
                hint="Appointment times will be shown in this timezone."
              >
                <select
                  id="reg-time-zone"
                  value={formValues.timeZone}
                  onBlur={() => handleBlur("timeZone")}
                  onChange={(e) =>
                    handleChange("timeZone", e.target.value)
                  }
                  className={controlClass(
                    Boolean(errorFor("timeZone"))
                  )}
                  {...a11y(
                    "reg-time-zone",
                    errorFor("timeZone")
                  )}
                >
                  {timeZoneOptions.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  id="reg-password"
                  label="Password *"
                  error={errorFor("password")}
                >
                  <input
                    id="reg-password"
                    type="password"
                    autoComplete="new-password"
                    value={formValues.password}
                    onBlur={() => handleBlur("password")}
                    onChange={(e) =>
                      handleChange("password", e.target.value)
                    }
                    placeholder="Min. 8 characters"
                    className={controlClass(
                      Boolean(errorFor("password"))
                    )}
                    {...a11y(
                      "reg-password",
                      errorFor("password")
                    )}
                  />
                </Field>

                <Field
                  id="reg-confirm-password"
                  label="Confirm password *"
                  error={errorFor("confirmPassword")}
                >
                  <input
                    id="reg-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={formValues.confirmPassword}
                    onBlur={() => handleBlur("confirmPassword")}
                    onChange={(e) =>
                      handleChange(
                        "confirmPassword",
                        e.target.value
                      )
                    }
                    placeholder="Re-enter password"
                    className={controlClass(
                      Boolean(errorFor("confirmPassword"))
                    )}
                    {...a11y(
                      "reg-confirm-password",
                      errorFor("confirmPassword")
                    )}
                  />
                </Field>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`mt-3 w-full cursor-pointer rounded-xl bg-brand-600 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS}`}
              >
                {submitting
                  ? "Creating account…"
                  : "Complete Registration"}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
