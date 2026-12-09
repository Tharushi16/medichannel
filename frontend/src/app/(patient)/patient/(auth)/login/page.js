
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "../../../../../components/auth/CurrentUserProvider";
import { userApiError } from "../../../../../lib/api";
import {
  loginSchema,
  validateForm,
} from "../../../../../lib/validation/schemas";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2";

function validateLoginForm({ email, password }) {
  return validateForm(loginSchema, { email, password });
}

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

export default function PatientLoginPage() {
  const router = useRouter();
  const { refreshUser, clearUser } = useCurrentUser();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setFieldErrors(validateLoginForm({ email, password }));
  };

  const handleEmailChange = (value) => {
    setEmail(value);
    setAuthError("");

    if (touched.email) {
      setFieldErrors(validateLoginForm({ email: value, password }));
    }
  };

  const handlePasswordChange = (value) => {
    setPassword(value);
    setAuthError("");

    if (touched.password) {
      setFieldErrors(validateLoginForm({ email, password: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");

    const errors = validateLoginForm({ email, password });
    setTouched({ email: true, password: true });
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setAuthError(
        "Please correct the highlighted fields before signing in."
      );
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
        const apiError = new Error(
          data.message || "Unable to sign in."
        );
        apiError.status = response.status;
        throw apiError;
      }

      if (data.user?.role !== "CUSTOMER") {
        await clearWrongRoleSession();
        clearUser();

        setAuthError(
          "This login is for patient accounts. Please use the correct staff login."
        );
        return;
      }

      const currentUser = await refreshUser();

      if (!currentUser || currentUser.role !== "CUSTOMER") {
        await clearWrongRoleSession();
        clearUser();

        setAuthError(
          "Your session could not be verified. Please try signing in again."
        );
        return;
      }

      router.replace("/patient/dashboard");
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
        <div className="grid grid-cols-2 border-b border-brand-100 bg-page">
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
                d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2-2h-4M10 17l5-5-5-5M15 12H3"
              />
            </svg>
            <span>Patient Login</span>
          </div>

          <a
            href="/patient/register"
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
                d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zm10-3v6m3-3h-6"
              />
            </svg>
            <span>New Patient Registration</span>
          </a>
        </div>

        <div className="p-6 sm:p-8">
          <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-brand-900 sm:text-[32px]">
            Welcome Back
          </h1>

          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
            Sign in to manage appointments, track live queues, and join online consultations.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-6 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-rose-700"
            >
              <svg
                className="h-5 w-5 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 8v4m0 4h.01"
                />
              </svg>

              <p className="text-[13px] font-medium leading-snug sm:text-sm">
                {authError}
              </p>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-6 space-y-5"
          >
            <div>
              <label
                htmlFor="login-email"
                className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-brand-700"
              >
                Email address
              </label>

              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onBlur={() => handleBlur("email")}
                onChange={(e) => handleEmailChange(e.target.value)}
                placeholder="you@example.com"
                aria-invalid={emailInvalid}
                aria-describedby={
                  emailInvalid ? "login-email-error" : undefined
                }
                className={`w-full rounded-xl border bg-surface px-4 py-3 text-sm text-brand-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 focus:ring-brand-400/40 ${
                  emailInvalid
                    ? "border-rose-400 bg-rose-50/30 focus:border-rose-500"
                    : "border-brand-200 focus:border-brand-600"
                }`}
              />

              {emailInvalid && (
                <p
                  id="login-email-error"
                  className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600"
                >
                  <span aria-hidden="true">•</span>
                  <span>{fieldErrors.email}</span>
                </p>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-[11px] font-bold uppercase tracking-wider text-brand-700"
                >
                  Password
                </label>

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-controls="login-password"
                  className={`rounded text-[11px] font-semibold text-brand-600 hover:text-brand-800 hover:underline ${FOCUS}`}
                >
                  {showPassword ? "Hide password" : "Show password"}
                </button>
              </div>

              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onBlur={() => handleBlur("password")}
                onChange={(e) => handlePasswordChange(e.target.value)}
                placeholder="Enter your password"
                aria-invalid={passwordInvalid}
                aria-describedby={
                  passwordInvalid ? "login-password-error" : undefined
                }
                className={`w-full rounded-xl border bg-surface px-4 py-3 text-sm text-brand-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 focus:ring-brand-400/40 ${
                  passwordInvalid
                    ? "border-rose-400 bg-rose-50/30 focus:border-rose-500"
                    : "border-brand-200 focus:border-brand-600"
                }`}
              />

              {passwordInvalid && (
                <p
                  id="login-password-error"
                  className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600"
                >
                  <span aria-hidden="true">•</span>
                  <span>{fieldErrors.password}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full cursor-pointer rounded-xl bg-brand-600 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS}`}
            >
              {submitting ? "Signing in…" : "Sign In to Patient Portal"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
