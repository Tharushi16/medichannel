
"use client";

import { useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  CreditCard,
  CalendarDays,
  Phone,
  MapPin,
  Globe2,
  ShieldCheck,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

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

function formatDate(value) {
  if (!value) return "Not provided";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-LK", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function ProfileInfoCard({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700 shadow-sm">
        <Icon size={19} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold text-slate-800">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
}

function FormLabel({ htmlFor, children }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-2 block text-sm font-semibold text-slate-700"
    >
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-100";

export default function PatientProfilePage() {
  const [profile, setProfile] = useState(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [originalForm, setOriginalForm] = useState(INITIAL_FORM);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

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
            "Asia/Colombo",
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

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
    setError("");
  }

  function resetForm() {
    setForm(originalForm);
    setMessage("");
    setError("");
  }

  const hasChanges =
    JSON.stringify(form) !== JSON.stringify(originalForm);

  async function saveProfile(event) {
    event.preventDefault();

    if (saving) return;

    const phone = form.phone.trim();
    const address = form.address.trim();
    const timeZone = form.timeZone.trim();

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

    if (address.length > 500) {
      setError("Address cannot exceed 500 characters.");
      setMessage("");
      return;
    }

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

  if (loading) {
    return (
      <section className="mx-auto max-w-6xl">
        <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <LoaderCircle
            size={36}
            className="animate-spin text-teal-700"
          />

          <p className="mt-4 text-sm font-medium text-slate-500">
            Loading your profile...
          </p>
        </div>
      </section>
    );
  }

  if (!profile) {
    return (
      <section className="mx-auto max-w-6xl">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
          <div className="flex items-center gap-3">
            <AlertCircle className="text-rose-600" size={23} />

            <h2 className="text-lg font-bold text-rose-800">
              Unable to load profile
            </h2>
          </div>

          <p role="alert" className="mt-3 text-sm text-rose-700">
            {error || "Your profile information could not be loaded."}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-800"
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  const initials = profile.fullName
    ? profile.fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
    : "P";

  return (
    <section className="mx-auto max-w-6xl space-y-6">

      {/* Page heading */}
      <div>
        <div className="flex items-center gap-2 text-sm font-semibold text-teal-700">
          <UserRound size={17} />
          <span>MY ACCOUNT</span>
        </div>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          My Profile
        </h1>

        <p className="mt-2 text-sm text-slate-500 sm:text-base">
          View your personal information and manage your contact details.
        </p>
      </div>

      {/* Profile banner */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-3 bg-gradient-to-r from-[#0b2e6f] via-[#087f91] to-[#00afa9]" />

        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#e5f8f6] text-2xl font-bold text-[#007f79] ring-4 ring-white shadow-sm">
            {initials}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="break-words text-xl font-bold text-slate-900 sm:text-2xl">
              {profile.fullName || "Patient"}
            </h2>

            <p className="mt-1 break-all text-sm text-slate-500">
              {profile.email || "Email not available"}
            </p>

            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              <ShieldCheck size={15} />
              Patient account
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
            <p className="text-xs font-medium text-slate-500">
              Account information
            </p>

            <p className="mt-1 text-sm font-bold text-slate-800">
              Personal profile
            </p>
          </div>
        </div>
      </div>

      {/* Identity information */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#0b2e6f]">
            <ShieldCheck size={20} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Identity information
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              These details are protected and cannot be edited here.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <ProfileInfoCard
            icon={UserRound}
            label="Full name"
            value={profile.fullName}
          />

          <ProfileInfoCard
            icon={Mail}
            label="Email address"
            value={profile.email}
          />

          <ProfileInfoCard
            icon={CreditCard}
            label="NIC"
            value={profile.nic}
          />

          <ProfileInfoCard
            icon={CalendarDays}
            label="Date of birth"
            value={formatDate(profile.dateOfBirth)}
          />
        </div>
      </div>

      {/* Editable profile form */}
      <form
        onSubmit={saveProfile}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="border-b border-slate-100 p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <UserRound size={20} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Contact information
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Keep your contact information up to date.
              </p>
            </div>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2">

            {/* Phone */}
            <div>
              <FormLabel htmlFor="phone">
                Phone number
              </FormLabel>

              <div className="relative">
                <Phone
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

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
                  className={`${inputClass} pl-11`}
                />
              </div>
            </div>

            {/* Gender */}
            <div>
              <FormLabel htmlFor="gender">
                Gender
              </FormLabel>

              <select
                id="gender"
                name="gender"
                value={form.gender}
                onChange={handleChange}
                className={inputClass}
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
              <FormLabel htmlFor="address">
                Residential address
              </FormLabel>

              <div className="relative">
                <MapPin
                  size={18}
                  className="absolute left-4 top-4 text-slate-400"
                />

                <textarea
                  id="address"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  maxLength={500}
                  rows={4}
                  placeholder="Enter your residential address"
                  className={`${inputClass} resize-y pl-11`}
                />
              </div>

              <p className="mt-1 text-right text-xs text-slate-400">
                {form.address.length}/500 characters
              </p>
            </div>
          </div>
        </div>

        {/* Display settings */}
        <div className="p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#0b2e6f]">
              <Globe2 size={20} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Display settings
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Set the timezone used to display appointment times.
              </p>
            </div>
          </div>

          <div className="mt-6">
            <FormLabel htmlFor="timeZone">
              Timezone
            </FormLabel>

            <input
              id="timeZone"
              name="timeZone"
              required
              value={form.timeZone}
              onChange={handleChange}
              placeholder="Asia/Colombo"
              className={inputClass}
            />

            <p className="mt-2 text-xs text-slate-500">
              Enter a valid IANA timezone, for example Asia/Colombo,
              Europe/London or America/New_York.
            </p>

            {form.timeZone && isValidTimeZone(form.timeZone) && (
              <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <CheckCircle2 size={15} />
                Valid timezone
              </p>
            )}
          </div>
        </div>

        {/* Feedback messages */}
        {error && (
          <div
            role="alert"
            className="mx-5 mb-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:mx-7"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mx-5 mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 sm:mx-7"
          >
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            <p>{message}</p>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 p-5 sm:flex-row sm:justify-end sm:px-7">
          <button
            type="button"
            onClick={resetForm}
            disabled={saving || !hasChanges}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw size={17} />
            Reset changes
          </button>

          <button
            type="submit"
            disabled={saving || !hasChanges}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b2e6f] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#082454] focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {saving ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Saving profile...
              </>
            ) : (
              <>
                <Save size={17} />
                Save changes
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
