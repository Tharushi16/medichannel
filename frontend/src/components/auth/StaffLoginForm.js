
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "./CurrentUserProvider";
import { userApiError } from "../../lib/api";
import {
  loginSchema,
  validateForm,
} from "../../lib/validation/schemas";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2";

const ROLE_DASHBOARDS = {
  ADMIN: "/admin/dashboard",
  MANAGER: "/manager/dashboard",
  DOCTOR: "/doctor/dashboard",
  CUSTOMER: "/patient/dashboard",
  CASHIER: "/cashier/dashboard",
  PHARMACY: "/pharmacy/dashboard",
};

function getCookie(name) {
  if (typeof document === "undefined") return null;

  const prefix = `${name}=`;
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(prefix));

  return cookie
    ? decodeURIComponent(cookie.substring(prefix.length))
    : null;
}

async function clearWrongRoleSession() {
  const csrfToken = getCookie("XSRF-TOKEN");

  if (!csrfToken) return;

  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        "X-XSRF-TOKEN": csrfToken,
      },
      cache: "no-store",
    });
  } catch {
    // Do not expose cleanup errors as login errors.
  }
}

export default function StaffLoginForm({
  role,
  title,
  description,
  dashboard,
}) {
  const router = useRouter();
  const { refreshUser, clearUser } = useCurrentUser();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const validate = (values) =>
    validateForm(loginSchema, values);

  const handleBlur = (field) => {
    setTouched((previous) => ({
      ...previous,
      [field]: true,
    }));

    setFieldErrors(validate({ email, password }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setAuthError("");

    const errors = validate({ email, password });

    setTouched({
      email: true,
      password: true,
    });

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setAuthError("Please correct the highlighted fields.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
        cache: "no-store",
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const error = new Error(
          data.message || "Unable to sign in."
        );
        error.status = response.status;
        throw error;
      }

      const authenticatedRole = data.user?.role;
      const destination = ROLE_DASHBOARDS[authenticatedRole];

      if (authenticatedRole !== role || !destination) {
        await clearWrongRoleSession();
        clearUser();

        setAuthError(
          authenticatedRole !== role
            ? `This account is not authorized for the ${title} portal. Please use the correct login page.`
            : "Your account has an unsupported role. Please contact the administrator."
        );

        return;
      }

      // Load the authenticated user into the shared React context.
      const currentUser = await refreshUser();

      if (!currentUser || currentUser.role !== role) {
        await clearWrongRoleSession();
        clearUser();

        setAuthError(
          "Your session could not be verified. Please try signing in again."
        );

        return;
      }

      router.replace(dashboard || destination);
      router.refresh();
    } catch (error) {
      setAuthError(
        userApiError(
          error,
          "Unable to sign in. Please try again."
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const emailInvalid = Boolean(
    touched.email && fieldErrors.email
  );

  const passwordInvalid = Boolean(
    touched.password && fieldErrors.password
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-page px-4 py-12 text-brand-900 sm:px-6">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-brand-100 bg-surface shadow-lg">
        <div className="border-b border-brand-100 bg-page px-6 py-5 text-center">
          <h1 className="text-xl font-extrabold text-brand-900">
            MediChannel
          </h1>

          <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-brand-600">
            {title} Portal
          </p>
        </div>

        <div className="p-6 sm:p-8">
          <h2 className="text-[28px] font-extrabold leading-tight tracking-tight text-brand-900 sm:text-[32px]">
            {title} Login
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {description}
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-medium text-rose-700"
            >
              {authError}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-6 space-y-5"
          >
            <div>
              <label
                htmlFor="staff-email"
                className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-brand-700"
              >
                Email Address
              </label>

              <input
                id="staff-email"
                type="email"
                autoComplete="username"
                value={email}
                onBlur={() => handleBlur("email")}
                onChange={(event) => {
                  const value = event.target.value;
                  setEmail(value);
                  setAuthError("");

                  if (touched.email) {
                    setFieldErrors(
                      validate({ email: value, password })
                    );
                  }
                }}
                placeholder="you@example.com"
                aria-invalid={emailInvalid}
                aria-describedby={
                  emailInvalid
                    ? "staff-email-error"
                    : undefined
                }
                className={`w-full rounded-xl border bg-surface px-4 py-3 text-sm text-brand-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 focus:ring-brand-400/40 ${
                  emailInvalid
                    ? "border-rose-400 bg-rose-50/30"
                    : "border-brand-200 focus:border-brand-600"
                }`}
              />

              {emailInvalid && (
                <p
                  id="staff-email-error"
                  className="mt-1.5 text-xs font-medium text-rose-600"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="staff-password"
                  className="text-[11px] font-bold uppercase tracking-wider text-brand-700"
                >
                  Password
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-pressed={showPassword}
                  className={`text-[11px] font-semibold text-brand-600 hover:underline ${FOCUS}`}
                >
                  {showPassword
                    ? "Hide password"
                    : "Show password"}
                </button>
              </div>

              <input
                id="staff-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onBlur={() => handleBlur("password")}
                onChange={(event) => {
                  const value = event.target.value;
                  setPassword(value);
                  setAuthError("");

                  if (touched.password) {
                    setFieldErrors(
                      validate({ email, password: value })
                    );
                  }
                }}
                placeholder="Enter your password"
                aria-invalid={passwordInvalid}
                aria-describedby={
                  passwordInvalid
                    ? "staff-password-error"
                    : undefined
                }
                className={`w-full rounded-xl border bg-surface px-4 py-3 text-sm text-brand-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 focus:ring-brand-400/40 ${
                  passwordInvalid
                    ? "border-rose-400 bg-rose-50/30"
                    : "border-brand-200 focus:border-brand-600"
                }`}
              />

              {passwordInvalid && (
                <p
                  id="staff-password-error"
                  className="mt-1.5 text-xs font-medium text-rose-600"
                >
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full cursor-pointer rounded-xl bg-brand-600 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS}`}
            >
              {submitting
                ? "Signing in..."
                : `Sign In to ${title} Portal`}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Authorized {title.toLowerCase()} accounts only.
          </p>
        </div>
      </div>
    </main>
  );
}
