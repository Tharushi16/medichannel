"use client";

import { useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";

const INITIAL_FORM = {
  phone: "",
  address: "",
  gender: "",
  timeZone: "",
};

function isValidTimeZone(value) {
  try {
    Intl.DateTimeFormat(undefined, {
      timeZone: value,
    });
    return true;
  } catch {
    return false;
  }
}

function ReadOnly({ label, value }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </label>

      <div className="min-h-12 rounded-xl border border-slate-100 bg-slate-50 p-3 text-slate-600">
        {value || "—"}
      </div>
    </div>
  );
}

export default function PatientProfilePage() {
  const [profile, setProfile] = useState(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [originalForm, setOriginalForm] = useState(INITIAL_FORM);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load patient profile
  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const data = await apiFetch("/patients/me");

        if (!active) return;

        const values = {
          phone: data.phone || "",
          address: data.address || "",
          gender: data.gender || "",
          timeZone:
            data.timeZone ||
            Intl.DateTimeFormat().resolvedOptions().timeZone ||
            "UTC",
        };

        setProfile(data);
        setForm(values);
        setOriginalForm(values);
        setError("");
      } catch (requestError) {
        if (active) {
          setError(userApiError(requestError));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  // Update form fields
  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
    setError("");
  }

  // Reset to the last saved profile
  function resetForm() {
    setForm(originalForm);
    setMessage("");
    setError("");
  }

  const hasChanges =
    JSON.stringify(form) !== JSON.stringify(originalForm);

  // Save profile
  async function saveProfile(event) {
    event.preventDefault();

    if (saving) return;

    const phone = form.phone.trim();
    const address = form.address.trim();
    const timeZone = form.timeZone.trim();

    // Phone validation
    if (!phone) {
      setError("Phone number is required.");
      setMessage("");
      return;
    }

    if (!/^[+\d\s()-]+$/.test(phone)) {
      setError("Please enter a valid phone number.");
      setMessage("");
      return;
    }

    const digits = phone.replace(/\D/g, "");

    if (digits.length < 7 || digits.length > 15) {
      setError("Phone number must contain 7–15 digits.");
      setMessage("");
      return;
    }

    // Address validation
    if (address.length > 500) {
      setError("Address cannot exceed 500 characters.");
      setMessage("");
      return;
    }

    // Timezone validation
    if (!timeZone || !isValidTimeZone(timeZone)) {
      setError(
        "Please enter a valid timezone, such as Asia/Colombo."
      );
      setMessage("");
      return;
    }

    const updatedForm = {
      phone,
      address,
      gender: form.gender,
      timeZone,
    };

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const updated = await apiFetch("/patients/me", {
        method: "PUT",
        body: JSON.stringify(updatedForm),
      });

      const savedValues = {
        phone: updated.phone || phone,
        address: updated.address || address,
        gender: updated.gender || "",
        timeZone: updated.timeZone || timeZone,
      };

      setProfile(updated);
      setForm(savedValues);
      setOriginalForm(savedValues);

      setMessage("Your profile has been updated successfully.");
    } catch (requestError) {
      setError(userApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  // Loading state
  if (loading) {
    return (
      <section className="mx-auto max-w-4xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-700" />

          <p className="mt-4 text-slate-500">
            Loading your profile...
          </p>
        </div>
      </section>
    );
  }

  // Error state when profile cannot be loaded
  if (!profile && error) {
    return (
      <section className="mx-auto max-w-4xl">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
          <h2 className="text-xl font-semibold text-rose-800">
            Unable to load profile
          </h2>

          <p role="alert" className="mt-3 text-rose-700">
            {error}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl">
      {/* Header */}
      <div className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
          My profile
        </p>

        <h1 className="mt-2 text-3xl font-semibold text-slate-900">
          Personal information
        </h1>

        <p className="mt-2 text-slate-500">
          Manage your contact information and timezone.
          Identity information is protected.
        </p>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={saveProfile}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
      >
        {/* Identity Information */}
        <div>
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-slate-900">
              Identity information
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              These details cannot be edited here.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <ReadOnly
              label="Full name"
              value={profile?.fullName}
            />

            <ReadOnly
              label="Email"
              value={profile?.email}
            />

            <ReadOnly
              label="NIC"
              value={profile?.nic}
            />

            <ReadOnly
              label="Date of birth"
              value={profile?.dateOfBirth}
            />
          </div>
        </div>

        {/* Editable Information */}
        <div className="mt-8 border-t border-slate-100 pt-7">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-slate-900">
              Contact information
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Update the information used for communication.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {/* Phone */}
            <div>
              <label
                htmlFor="phone"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Phone number
              </label>

              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                maxLength={30}
                value={form.phone}
                onChange={handleChange}
                placeholder="+94 77 123 4567"
                className="w-full rounded-xl border border-slate-200 p-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            {/* Gender */}
            <div>
              <label
                htmlFor="gender"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Gender
              </label>

              <select
                id="gender"
                name="gender"
                value={form.gender}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              >
                <option value="">Select an option</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
                <option value="PREFER_NOT_TO_SAY">
                  Prefer not to say
                </option>
              </select>
            </div>

            {/* Address */}
            <div className="sm:col-span-2">
              <label
                htmlFor="address"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Address
              </label>

              <textarea
                id="address"
                name="address"
                value={form.address}
                onChange={handleChange}
                maxLength={500}
                rows={4}
                placeholder="Enter your address"
                className="w-full resize-y rounded-xl border border-slate-200 p-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />

              <p className="mt-1 text-right text-xs text-slate-400">
                {form.address.length}/500
              </p>
            </div>
          </div>
        </div>

        {/* Timezone */}
        <div className="mt-8 border-t border-slate-100 pt-7">
          <h2 className="text-lg font-semibold text-slate-900">
            Display settings
          </h2>

          <div className="mt-5">
            <label
              htmlFor="timeZone"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Timezone
            </label>

            <input
              id="timeZone"
              name="timeZone"
              required
              value={form.timeZone}
              onChange={handleChange}
              placeholder="Asia/Colombo"
              className="w-full rounded-xl border border-slate-200 p-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />

            <p className="mt-2 text-sm text-slate-500">
              Enter a valid IANA timezone, such as
              Asia/Colombo, Europe/London or America/New_York.
            </p>

            {form.timeZone && isValidTimeZone(form.timeZone) && (
              <p className="mt-2 text-sm text-emerald-700">
                Valid timezone
              </p>
            )}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {/* Success */}
        {message && (
          <div
            role="status"
            className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            {message}
          </div>
        )}

        {/* Buttons */}
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={resetForm}
            disabled={saving || !hasChanges}
            className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Reset changes
          </button>

          <button
            type="submit"
            disabled={saving || !hasChanges}
            className="rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {saving ? "Saving profile..." : "Save changes"}
          </button>
        </div>
      </form>
    </section>
  );
}