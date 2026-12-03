
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch, userApiError } from "../../../../../../lib/api";
import { formatSessionRange, readableStatus } from "../../../../../../lib/patient";

/** Creates the appointment against the selected live session after validating the reason. */
function SessionModeContent() {
  const router = useRouter();
  const params = useSearchParams();
  const sessionId = params.get("sessionId");

  const [session, setSession] = useState(null);
  const [doctor, setDoctor] = useState(null);
  const [timeZone, setTimeZone] = useState("UTC");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Load the selected session, doctor and patient's timezone.
  useEffect(() => {
    if (!sessionId) {
      setError("Choose a session before continuing.");
      setLoading(false);
      return;
    }

    let active = true;

    async function loadSessionData() {
      setLoading(true);
      setError("");

      try {
        const [sessionData, doctors, patient] = await Promise.all([
          apiFetch(`/sessions/${sessionId}`),
          apiFetch("/doctors/public"),
          apiFetch("/patients/me"),
        ]);

        if (!active) return;

        const selectedDoctor = (doctors || []).find(
          (item) => String(item.id) === String(sessionData.doctorId)
        );

        setSession(sessionData);
        setDoctor(selectedDoctor || null);
        setTimeZone(patient?.timeZone || "UTC");

        if (!selectedDoctor) {
          setError("The doctor for this session could not be found.");
        }
      } catch (requestError) {
        if (active) {
          setError(
            userApiError(
              requestError,
              "Unable to load the selected session."
            )
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSessionData();

    return () => {
      active = false;
    };
  }, [sessionId]);

  // Submit the booking request.
  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    const trimmedReason = reason.trim();

    if (trimmedReason.length < 3) {
      setError("Please enter at least 3 characters for the reason.");
      return;
    }

    if (!sessionId || !session || !doctor) {
      setError("The selected session is unavailable.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const patient = await apiFetch("/patients/me");

      const appointment = await apiFetch("/appointments", {
        method: "POST",
        body: JSON.stringify({
          sessionId: Number(sessionId),
          patientId: patient.id,
          reasonForVisit: trimmedReason,
        }),
      });

      if (!appointment?.id) {
        throw new Error("The booking response did not contain an appointment ID.");
      }

      router.push(
        `/patient/appointments/receipt?appointmentId=${appointment.id}`
      );
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to book this appointment. Please try again."
        )
      );
    } finally {
      setSaving(false);
    }
  }

  const fee = Number(
    session?.consultationFee ?? doctor?.consultationFee ?? 0
  );

  return (
    <section className="mx-auto max-w-3xl">
      {/* Header */}
      <header className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
          Confirm booking
        </p>

        <h1 className="mt-2 text-3xl font-semibold text-slate-900">
          Session details and reason
        </h1>

        <p className="mt-1 text-slate-500">
          Review your selected session and enter the reason for your visit.
        </p>
      </header>

      {/* Loading */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-500 shadow-sm">
          Loading session details...
        </div>
      ) : !session || !doctor ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-700"
        >
          {error || "This session is no longer available."}

          <button
            type="button"
            onClick={() => router.push("/patient/appointments/book_appointment")}
            className="mt-4 block font-semibold underline"
          >
            Find another session
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          {/* Selected session */}
          <section className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-teal-700">
              {doctor.specialisationName}
            </p>

            <h2 className="mt-1 text-xl font-semibold text-slate-900">
              {doctor.fullName}
            </h2>

            <p className="mt-3 text-slate-600">
              {formatSessionRange(session, timeZone)}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              {readableStatus(session.sessionType)}
            </p>

            <div className="mt-4 border-t border-slate-200 pt-3">
              <p className="text-sm text-slate-500">
                Consultation fee
              </p>

              <p className="mt-1 text-xl font-bold text-slate-900">
                LKR {fee.toLocaleString("en-LK")}
              </p>
            </div>
          </section>

          {/* Reason */}
          <div className="mt-6">
            <label
              htmlFor="reason"
              className="block font-semibold text-slate-800"
            >
              Reason for visit <span className="text-rose-600">*</span>
            </label>

            <p className="mt-1 text-sm text-slate-500">
              Briefly explain why you need this consultation.
            </p>

            <textarea
              id="reason"
              required
              minLength={3}
              maxLength={2000}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (error) setError("");
              }}
              className="mt-3 min-h-36 w-full resize-y rounded-lg border border-slate-200 p-3 text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              placeholder="Describe your symptoms or reason for consultation..."
            />

            <div className="mt-1 flex justify-between text-xs text-slate-400">
              <span>Minimum 3 characters</span>
              <span>{reason.length}/2000</span>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="mt-6 flex flex-wrap justify-between gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => router.back()}
              className="rounded-lg border border-slate-200 px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Back
            </button>

            <button
              type="submit"
              disabled={saving || reason.trim().length < 3}
              className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
            >
              {saving ? "Booking appointment..." : "Confirm appointment"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

/** Suspense is required when using useSearchParams in the page. */
export default function SessionModePage() {
  return (
    <Suspense
      fallback={
        <section className="mx-auto max-w-3xl">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-500">
            Loading session...
          </div>
        </section>
      }
    >
      <SessionModeContent />
    </Suspense>
  );
}
