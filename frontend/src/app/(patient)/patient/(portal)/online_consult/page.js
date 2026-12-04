"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import {
  formatPatientDate,
  formatSessionRange,
  readableStatus,
} from "../../../../../lib/patient";
import { connectRealtime } from "../../../../../lib/realtime";

function PrescriptionList({ prescriptions }) {
  if (!prescriptions?.length) {
    return <span className="text-slate-500">Not recorded</span>;
  }

  return (
    <ul className="mt-2 list-disc space-y-1 pl-5">
      {prescriptions.map((item, index) => (
        <li key={`${item.name}-${index}`}>
          <span className="font-semibold">{item.name}</span>
          {item.dosage && ` — ${item.dosage}`}
          {item.frequency && `, ${item.frequency}`}
          {item.duration && `, ${item.duration}`}
        </li>
      ))}
    </ul>
  );
}

function sortMessages(messages) {
  return [...messages].sort((a, b) => {
    const dateA = new Date(a.sentAt || 0).getTime();
    const dateB = new Date(b.sentAt || 0).getTime();
    return dateA - dateB;
  });
}

/** Loads online appointments and manages the patient's protected consultation chat. */
export default function PatientOnlineConsultationPage() {
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patientUserId, setPatientUserId] = useState(null);

  const [selectedId, setSelectedId] = useState("");
  const [consultation, setConsultation] = useState(null);
  const [messages, setMessages] = useState([]);

  const [message, setMessage] = useState("");
  const [timeZone, setTimeZone] = useState("UTC");

  const [loading, setLoading] = useState(true);
  const [roomLoading, setRoomLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const [connectionStatus, setConnectionStatus] =
    useState("disconnected");

  const [doctorTyping, setDoctorTyping] = useState(false);

  const [error, setError] = useState("");

  const realtimeRef = useRef(null);
  const unsubscribeRef = useRef(null);
  const typingTimerRef = useRef(null);
  const messageContainerRef = useRef(null);

  // Load patient appointments and related data
  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [
          appointmentData,
          sessionData,
          doctorData,
          patient,
        ] = await Promise.all([
          apiFetch("/appointments/mine"),
          apiFetch("/sessions"),
          apiFetch("/doctors/public"),
          apiFetch("/patients/me"),
        ]);

        if (!active) return;

        const availableSessions = sessionData || [];

        const onlineAppointments = (appointmentData || [])
          .filter((appointment) => {
            const session = availableSessions.find(
              (item) =>
                String(item.id) ===
                String(appointment.sessionId)
            );

            return (
              session?.sessionType === "ONLINE" &&
              [
                "BOOKED",
                "ARRIVED",
                "IN_CONSULTATION",
                "COMPLETED",
              ].includes(appointment.appointmentStatus)
            );
          })
          .sort((a, b) => {
            const dateA = new Date(a.bookedAt || 0).getTime();
            const dateB = new Date(b.bookedAt || 0).getTime();
            return dateB - dateA;
          });

        const queryId =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get(
                "appointmentId"
              )
            : null;

        setAppointments(onlineAppointments);
        setSessions(availableSessions);
        setDoctors(doctorData || []);
        setTimeZone(patient?.timeZone || "UTC");

        setPatientUserId(
          patient?.userId ?? patient?.user?.id ?? null
        );

        const initialAppointment =
          onlineAppointments.find(
            (item) => String(item.id) === String(queryId)
          ) || onlineAppointments[0];

        setSelectedId(
          initialAppointment
            ? String(initialAppointment.id)
            : ""
        );
      } catch (requestError) {
        if (active) {
          setError(userApiError(requestError));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInitialData();

    return () => {
      active = false;
    };
  }, []);

  // Match appointments with their sessions and doctors
  const records = useMemo(() => {
    return appointments.map((appointment) => {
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
    });
  }, [appointments, sessions, doctors]);

  const selected = useMemo(
    () =>
      records.find(
        (item) =>
          String(item.appointment.id) === String(selectedId)
      ),
    [records, selectedId]
  );

  // Load the selected consultation and message history
  useEffect(() => {
    if (!selectedId || !selected) {
      setConsultation(null);
      setMessages([]);
      setRoomLoading(false);
      return;
    }

    let active = true;

    setConsultation(null);
    setMessages([]);
    setDoctorTyping(false);
    setError("");
    setRoomLoading(true);

    async function loadRoom() {
      try {
        const consultationData = await apiFetch(
          `/consultations/appointment/${selected.appointment.id}`
        );

        if (!active) return;

        setConsultation(consultationData);

        const messageData = await apiFetch(
          `/consultations/${consultationData.id}/messages`
        );

        if (!active) return;

        setMessages(sortMessages(messageData || []));
      } catch (requestError) {
        if (active) {
          setError(
            userApiError(
              requestError,
              "The doctor has not opened this consultation room yet."
            )
          );
        }
      } finally {
        if (active) setRoomLoading(false);
      }
    }

    loadRoom();

    return () => {
      active = false;
    };
  }, [selectedId]);

  // Connect to real-time consultation updates
  useEffect(() => {
    if (!consultation?.id) return undefined;

    let active = true;
    let unsubscribe = () => {};

    async function setupConnection() {
      try {
        const client = await connectRealtime({
          onStatus: (status) => {
            if (active) setConnectionStatus(status);
          },
        });

        if (!active) {
          client.close();
          return;
        }

        realtimeRef.current = client;

        unsubscribe = client.subscribe(
          `/topic/consultations/${consultation.id}`,
          (incoming) => {
            if (!active || !incoming) return;

            // Incoming chat message
            if (
              Object.prototype.hasOwnProperty.call(
                incoming,
                "message"
              )
            ) {
              setMessages((current) => {
                const alreadyExists = current.some(
                  (item) =>
                    String(item.id) === String(incoming.id)
                );

                if (alreadyExists) return current;

                return sortMessages([...current, incoming]);
              });

              return;
            }

            // Typing indicator
            if (incoming.senderUserId !== undefined) {
              const isDoctor =
                patientUserId != null &&
                String(incoming.senderUserId) !==
                  String(patientUserId);

              if (isDoctor) {
                setDoctorTyping(Boolean(incoming.typing));
              }
            }
          }
        );

        unsubscribeRef.current = unsubscribe;
      } catch {
        if (active) {
          setConnectionStatus("unavailable");
        }
      }
    }

    setupConnection();

    return () => {
      active = false;

      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }

      unsubscribe();

      unsubscribeRef.current = null;

      realtimeRef.current?.close();
      realtimeRef.current = null;

      setDoctorTyping(false);
    };
  }, [consultation?.id, patientUserId]);

  // Automatically scroll to the latest message
  useEffect(() => {
    const container = messageContainerRef.current;

    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, doctorTyping]);

  // Stop typing notification
  function stopTyping() {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    if (realtimeRef.current && consultation?.id) {
      try {
        realtimeRef.current.send(
          `/app/consultations/${consultation.id}/typing`,
          { typing: false }
        );
      } catch {
        // Connection state is displayed separately.
      }
    }
  }

  // Send a chat message
  async function sendMessage(event) {
    event.preventDefault();

    const text = message.trim();

    if (!text || !consultation || sending) return;

    if (consultation.completedAt) {
      setError("This consultation has been completed.");
      return;
    }

    setSending(true);
    setError("");

    stopTyping();

    try {
      if (connectionStatus === "connected" && realtimeRef.current) {
        realtimeRef.current.send(
          `/app/consultations/${consultation.id}/send`,
          { message: text }
        );

        // The server broadcasts the message.
        // Do not append locally to avoid duplicates.
      } else {
        // Fallback to REST if real-time chat is unavailable
        const sent = await apiFetch(
          `/consultations/${consultation.id}/messages`,
          {
            method: "POST",
            body: JSON.stringify({ message: text }),
          }
        );

        setMessages((current) => {
          const alreadyExists = current.some(
            (item) => String(item.id) === String(sent.id)
          );

          return alreadyExists
            ? current
            : sortMessages([...current, sent]);
        });
      }

      setMessage("");
    } catch (requestError) {
      setError(userApiError(requestError));
    } finally {
      setSending(false);
    }
  }

  // Handle typing
  function updateMessage(event) {
    const value = event.target.value.slice(0, 1000);

    setMessage(value);

    if (
      !realtimeRef.current ||
      connectionStatus !== "connected" ||
      !consultation
    ) {
      return;
    }

    try {
      realtimeRef.current.send(
        `/app/consultations/${consultation.id}/typing`,
        { typing: Boolean(value.trim()) }
      );

      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }

      if (value.trim()) {
        typingTimerRef.current = setTimeout(() => {
          stopTyping();
        }, 3000);
      }
    } catch {
      // Connection status is displayed in the chat.
    }
  }

  function connectionLabel() {
    if (connectionStatus === "connected") {
      return "Connected";
    }

    if (
      connectionStatus === "reconnecting" ||
      connectionStatus === "connecting"
    ) {
      return "Reconnecting...";
    }

    return "Offline";
  }

  // Loading screen
  if (loading) {
    return (
      <section className="mx-auto max-w-6xl">
        <div className="rounded-2xl border bg-white p-10 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-700" />

          <p className="mt-4 text-slate-500">
            Loading online appointments...
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl">
      {/* Header */}
      <header className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
          MediChannel / Patient
        </p>

        <h1 className="mt-2 text-3xl font-semibold text-slate-900">
          Online consultation
        </h1>

        <p className="mt-2 text-slate-500">
          Private chat and consultation records are available
          only to you and your treating doctor.
        </p>
      </header>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={() => setError("")}
            className="font-semibold"
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {records.length === 0 ? (
          <div className="p-8 text-center">
            <h2 className="text-lg font-semibold text-slate-900">
              No online appointments
            </h2>

            <p className="mt-2 text-slate-500">
              Your online consultation appointments will appear
              here.
            </p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[300px_minmax(0,1fr)]">
            {/* Appointment Sidebar */}
            <aside className="border-b border-slate-200 p-4 lg:border-b-0 lg:border-r">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500">
                Your appointments
              </h2>

              <div className="space-y-3">
                {records.map((item) => {
                  const active =
                    String(item.appointment.id) ===
                    String(selectedId);

                  return (
                    <button
                      type="button"
                      key={item.appointment.id}
                      onClick={() =>
                        setSelectedId(
                          String(item.appointment.id)
                        )
                      }
                      aria-pressed={active}
                      className={`w-full rounded-xl border p-4 text-left transition ${
                        active
                          ? "border-teal-600 bg-teal-50 ring-1 ring-teal-100"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <strong className="block text-slate-900">
                        {item.doctor?.fullName ||
                          `Doctor #${item.session?.doctorId || ""}`}
                      </strong>

                      <span className="mt-1 block text-sm text-slate-500">
                        {item.doctor?.specialisationName ||
                          "Consultation"}
                      </span>

                      <span className="mt-2 block text-sm text-slate-600">
                        {item.session
                          ? formatSessionRange(
                              item.session,
                              timeZone
                            )
                          : "Session unavailable"}
                      </span>

                      <span className="mt-1 block text-xs text-slate-500">
                        Appointment #
                        {item.appointment.appointmentNumber}
                      </span>

                      <span className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                        {readableStatus(
                          item.appointment.appointmentStatus
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Consultation Room */}
            <div className="min-w-0 p-4 sm:p-6">
              {/* Doctor Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">
                    {selected?.doctor?.fullName ||
                      "Consultation room"}
                  </h2>

                  {selected && (
                    <>
                      <p className="mt-1 text-sm text-slate-500">
                        {selected.doctor?.specialisationName ||
                          "Online consultation"}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        {selected.session
                          ? formatSessionRange(
                              selected.session,
                              timeZone
                            )
                          : "Session unavailable"}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Appointment #
                        {selected.appointment.appointmentNumber}
                      </p>
                    </>
                  )}
                </div>

                {consultation && (
                  <span
                    className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                      connectionStatus === "connected"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        connectionStatus === "connected"
                          ? "bg-emerald-500"
                          : "bg-slate-400"
                      }`}
                    />

                    {connectionLabel()}
                  </span>
                )}
              </div>

              {/* Room Loading */}
              {roomLoading ? (
                <div className="py-12 text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-teal-700" />

                  <p className="mt-3 text-sm text-slate-500">
                    Loading consultation room...
                  </p>
                </div>
              ) : !consultation ? (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="font-semibold text-amber-800">
                    Consultation room unavailable
                  </p>

                  <p className="mt-2 text-sm text-amber-700">
                    The doctor may not have opened this
                    consultation room yet. Please try again
                    later.
                  </p>
                </div>
              ) : (
                <>
                  {/* Messages */}
                  <div
                    ref={messageContainerRef}
                    aria-label="Consultation messages"
                    className="mt-5 max-h-[450px] min-h-[250px] space-y-3 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-3 sm:p-4"
                  >
                    {messages.length === 0 ? (
                      <div className="flex min-h-56 items-center justify-center text-center">
                        <div>
                          <p className="font-medium text-slate-700">
                            No messages yet
                          </p>

                          <p className="mt-1 text-sm text-slate-500">
                            Start your conversation with
                            your doctor.
                          </p>
                        </div>
                      </div>
                    ) : (
                      messages.map((item) => {
                        const isPatient =
                          patientUserId != null &&
                          String(item.senderUserId) ===
                            String(patientUserId);

                        return (
                          <div
                            key={item.id}
                            className={`flex ${
                              isPatient
                                ? "justify-end"
                                : "justify-start"
                            }`}
                          >
                            <div
                              className={`max-w-[90%] break-words rounded-2xl p-3 sm:max-w-[75%] ${
                                isPatient
                                  ? "rounded-br-md bg-teal-700 text-white"
                                  : "rounded-bl-md border border-slate-200 bg-white text-slate-800"
                              }`}
                            >
                              <p className="whitespace-pre-wrap text-sm leading-6">
                                {item.message}
                              </p>

                              <time
                                className={`mt-2 block text-xs ${
                                  isPatient
                                    ? "text-teal-100"
                                    : "text-slate-400"
                                }`}
                              >
                                {item.sentAt
                                  ? formatPatientDate(
                                      item.sentAt,
                                      {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                      },
                                      timeZone
                                    )
                                  : ""}
                              </time>
                            </div>
                          </div>
                        );
                      })
                    )}

                    {doctorTyping && (
                      <div
                        className="rounded-lg px-2 py-1 text-xs italic text-slate-500"
                        role="status"
                      >
                        Doctor is typing...
                      </div>
                    )}
                  </div>

                  {/* Message Form */}
                  {!consultation.completedAt ? (
                    <form
                      className="mt-4"
                      onSubmit={sendMessage}
                    >
                      <label
                        htmlFor="consultation-message"
                        className="mb-2 block text-sm font-medium text-slate-700"
                      >
                        Write a message
                      </label>

                      <div className="flex flex-col gap-3 sm:flex-row">
                        <input
                          id="consultation-message"
                          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white p-3 text-slate-700 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                          value={message}
                          onChange={updateMessage}
                          maxLength={1000}
                          placeholder="Write a private message..."
                          disabled={sending}
                        />

                        <button
                          type="submit"
                          className="rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={
                            sending || !message.trim()
                          }
                        >
                          {sending ? "Sending..." : "Send"}
                        </button>
                      </div>

                      <p className="mt-2 text-right text-xs text-slate-400">
                        {message.length}/1000
                      </p>

                      {connectionStatus !== "connected" && (
                        <p className="mt-2 text-xs text-slate-500">
                          Chat is not connected. Messages will
                          attempt to use the secure API instead.
                        </p>
                      )}
                    </form>
                  ) : (
                    <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                      <p className="font-semibold text-emerald-800">
                        Consultation completed
                      </p>

                      <p className="mt-1 text-sm text-emerald-700">
                        Messaging is disabled for this
                        completed consultation.
                      </p>
                    </div>
                  )}

                  {/* Consultation Summary */}
                  {consultation.completedAt && (
                    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
                      <div className="border-b border-slate-100 pb-3">
                        <h3 className="text-lg font-semibold text-slate-900">
                          Consultation summary
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          Your recorded consultation
                          details.
                        </p>
                      </div>

                      <div className="mt-4 space-y-5">
                        <div>
                          <h4 className="text-sm font-semibold text-slate-700">
                            Diagnosis
                          </h4>

                          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                            {consultation.diagnosisSummary ||
                              "Not recorded"}
                          </p>
                        </div>

                        <div>
                          <h4 className="text-sm font-semibold text-slate-700">
                            Medical advice
                          </h4>

                          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                            {consultation.advice ||
                              "Not recorded"}
                          </p>
                        </div>

                        <div>
                          <h4 className="text-sm font-semibold text-slate-700">
                            Prescriptions
                          </h4>

                          <PrescriptionList
                            prescriptions={
                              consultation.prescriptions
                            }
                          />
                        </div>
                      </div>
                    </section>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </section>
    </section>
  );
}