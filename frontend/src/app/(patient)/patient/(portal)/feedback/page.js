"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import { formatSessionRange, readableStatus } from "../../../../../lib/patient";

export default function PatientFeedbackPage() {
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [timeZone, setTimeZone] = useState("UTC");

  const [drafts, setDrafts] = useState({});
  const [submitting, setSubmitting] = useState({});
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load patient feedback data
  async function load() {
    try {
      const [
        appointmentData,
        sessionData,
        doctorData,
        feedbackData,
        patient,
      ] = await Promise.all([
        apiFetch("/appointments/mine"),
        apiFetch("/sessions"),
        apiFetch("/doctors/public"),
        apiFetch("/feedback/mine"),
        apiFetch("/patients/me"),
      ]);

      setAppointments(appointmentData || []);
      setSessions(sessionData || []);
      setDoctors(doctorData || []);
      setFeedback(feedbackData || []);
      setTimeZone(patient?.timeZone || "UTC");
      setError("");
    } catch (requestError) {
      setError(userApiError(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Match completed appointments with sessions and doctors
  const visits = useMemo(() => {
    return appointments
      .filter(
        (appointment) =>
          appointment.appointmentStatus === "COMPLETED"
      )
      .map((appointment) => {
        const session = sessions.find(
          (item) =>
            String(item.id) === String(appointment.sessionId)
        );

        const doctor = doctors.find(
          (item) =>
            String(item.id) === String(session?.doctorId)
        );

        return {
          appointment,
          session,
          doctor,
        };
      })
      .sort((a, b) => {
        const dateA = new Date(
          a.session?.startAt || a.session?.sessionDate || 0
        ).getTime();

        const dateB = new Date(
          b.session?.startAt || b.session?.sessionDate || 0
        ).getTime();

        return dateB - dateA;
      });
  }, [appointments, sessions, doctors]);

  // Prevent duplicate feedback in the UI
  const submitted = useMemo(() => {
    return new Set(
      feedback.map((item) => String(item.appointmentId))
    );
  }, [feedback]);

  // Update a draft for a specific appointment
  function updateDraft(appointmentId, field, value) {
    setDrafts((previous) => ({
      ...previous,
      [appointmentId]: {
        ...previous[appointmentId],
        [field]: value,
      },
    }));
  }

  // Submit feedback
  async function submit(appointmentId) {
    const draft = drafts[appointmentId] || {};

    if (!draft.rating) {
      setError("Please select a rating.");
      setMessage("");
      return;
    }

    if (!draft.comment?.trim()) {
      setError("Please enter your feedback comment.");
      setMessage("");
      return;
    }

    if (draft.comment.trim().length < 3) {
      setError("Your comment must contain at least 3 characters.");
      setMessage("");
      return;
    }

    if (submitted.has(String(appointmentId))) {
      setError("Feedback has already been submitted for this appointment.");
      setMessage("");
      return;
    }

    if (submitting[appointmentId]) return;

    try {
      setSubmitting((previous) => ({
        ...previous,
        [appointmentId]: true,
      }));

      setError("");
      setMessage("");

      await apiFetch(`/feedback/appointments/${appointmentId}`, {
        method: "POST",
        body: JSON.stringify({
          rating: Number(draft.rating),
          comment: draft.comment.trim(),
        }),
      });

      setDrafts((previous) => {
        const updated = { ...previous };
        delete updated[appointmentId];
        return updated;
      });

      setMessage("Thank you! Your feedback has been submitted.");

      await load();
    } catch (requestError) {
      setError(userApiError(requestError));
    } finally {
      setSubmitting((previous) => ({
        ...previous,
        [appointmentId]: false,
      }));
    }
  }

  // Loading screen
  if (loading) {
    return (
      <section className="mx-auto max-w-5xl">
        <div className="rounded-2xl border bg-white p-10 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-700" />
          <p className="mt-4 text-slate-600">
            Loading your feedback...
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl">
      {/* Page Header */}
      <div className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
          Feedback
        </p>

        <h2 className="mt-2 text-3xl font-semibold text-slate-900">
          Tell us about your visit
        </h2>

        <p className="mt-2 text-slate-500">
          Share your experience to help us improve our healthcare
          services.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Success Message */}
      {message && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          {message}
        </div>
      )}

      {/* Completed Visits */}
      <div className="space-y-5">
        {visits.length === 0 ? (
          <div className="rounded-2xl border bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-teal-700">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.6}
                stroke="currentColor"
                className="h-7 w-7"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 10h8M8 14h5m-9 5V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14l-4-2H6l-2 2Z"
                />
              </svg>
            </div>

            <h3 className="mt-4 text-lg font-semibold text-slate-900">
              No completed visits yet
            </h3>

            <p className="mt-2 text-slate-500">
              Feedback becomes available after completing a
              consultation.
            </p>
          </div>
        ) : (
          visits.map(({ appointment, session, doctor }) => {
            const isSubmitted = submitted.has(
              String(appointment.id)
            );

            const isSubmitting = !!submitting[appointment.id];

            return (
              <article
                key={appointment.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6"
              >
                {/* Appointment Details */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-sm font-semibold text-teal-700">
                      {doctor?.specialisationName ||
                        doctor?.specialisation?.name ||
                        "Consultation"}
                    </p>

                    <h3 className="mt-1 text-xl font-semibold text-slate-900">
                      {doctor?.fullName || "Doctor"}
                    </h3>

                    <p className="mt-2 text-sm text-slate-500">
                      {session
                        ? formatSessionRange(session, timeZone)
                        : "Session details unavailable"}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      Appointment #{appointment.appointmentNumber}
                    </p>
                  </div>

                  <span className="w-fit rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700">
                    {readableStatus(
                      appointment.appointmentStatus
                    )}
                  </span>
                </div>

                {/* Submitted Feedback */}
                {isSubmitted ? (
                  <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                    <div className="flex items-center gap-2 text-emerald-700">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                        className="h-5 w-5"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m5 12 4 4L19 6"
                        />
                      </svg>

                      <span className="font-semibold">
                        Feedback submitted
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-emerald-700">
                      Thank you for sharing your experience.
                    </p>
                  </div>
                ) : (
                  /* Feedback Form */
                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <div className="grid gap-4">
                      {/* Rating */}
                      <div>
                        <label
                          htmlFor={`rating-${appointment.id}`}
                          className="mb-2 block text-sm font-medium text-slate-700"
                        >
                          Your rating
                        </label>

                        <select
                          id={`rating-${appointment.id}`}
                          value={
                            drafts[appointment.id]?.rating || ""
                          }
                          onChange={(event) =>
                            updateDraft(
                              appointment.id,
                              "rating",
                              event.target.value
                            )
                          }
                          disabled={isSubmitting}
                          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-700 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:opacity-60 sm:max-w-xs"
                        >
                          <option value="">
                            Select your rating
                          </option>

                          {[5, 4, 3, 2, 1].map((rating) => (
                            <option
                              key={rating}
                              value={rating}
                            >
                              {rating} / 5 -{" "}
                              {
                                {
                                  5: "Excellent",
                                  4: "Very good",
                                  3: "Good",
                                  2: "Fair",
                                  1: "Poor",
                                }[rating]
                              }
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Comment */}
                      <div>
                        <label
                          htmlFor={`comment-${appointment.id}`}
                          className="mb-2 block text-sm font-medium text-slate-700"
                        >
                          Your comments
                        </label>

                        <textarea
                          id={`comment-${appointment.id}`}
                          value={
                            drafts[appointment.id]?.comment || ""
                          }
                          onChange={(event) =>
                            updateDraft(
                              appointment.id,
                              "comment",
                              event.target.value
                            )
                          }
                          disabled={isSubmitting}
                          placeholder="Share your experience with the doctor and our service..."
                          maxLength={2000}
                          rows={4}
                          className="w-full resize-y rounded-xl border border-slate-200 p-3 text-slate-700 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:opacity-60"
                        />

                        <p className="mt-1 text-right text-xs text-slate-400">
                          {
                            (
                              drafts[appointment.id]?.comment ||
                              ""
                            ).length
                          } / 2000 characters
                        </p>
                      </div>

                      {/* Submit */}
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            submit(appointment.id)
                          }
                          disabled={isSubmitting}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isSubmitting ? (
                            <>
                              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                              Submitting...
                            </>
                          ) : (
                            "Submit feedback"
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Submitted Feedback History */}
      {feedback.length > 0 && (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5">
            <h3 className="text-xl font-semibold text-slate-900">
              Your submitted feedback
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Feedback you have previously shared.
            </p>
          </div>

          <div className="space-y-3">
            {feedback.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-100 bg-slate-50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {item.rating} / 5
                  </span>

                  <span className="text-sm text-slate-400">
                    Appointment #{item.appointmentNumber || item.appointmentId}
                  </span>
                </div>

                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                  {item.comment}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}