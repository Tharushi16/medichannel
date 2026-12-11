"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Clock,
  Lock,
  MessageSquare,
  Pill,
  Printer,
  Send,
  X,
} from "lucide-react";
import { apiFetch, userApiError } from "../../../../../lib/api";
import {
  formatPatientDate,
  formatSessionRange,
  readableStatus,
} from "../../../../../lib/patient";
import { connectRealtime } from "../../../../../lib/realtime";
import "./online_consult.css";

const UPCOMING_APPOINTMENT_STATUSES = ["BOOKED", "ARRIVED", "IN_CONSULTATION"];
const PREVIOUS_APPOINTMENT_STATUSES = ["COMPLETED", "NO_SHOW"];

const cx = (...classes) => classes.filter(Boolean).join(" ");

function getSessionStart(session) {
  if (!session) return null;

  if (session.startAt) {
    const date = new Date(session.startAt);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (session.sessionDate && session.startTime) {
    const date = new Date(`${session.sessionDate}T${session.startTime}`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

function sortMessages(messages) {
  return [...messages].sort(
    (a, b) =>
      new Date(a.sentAt || 0).getTime() - new Date(b.sentAt || 0).getTime()
  );
}

/** "Dr. Nimal Perera" -> "NP" for the avatar circle. */
function initialsOf(name = "") {
  const cleaned = name.replace(/^dr\.?\s+/i, "").trim();

  const letters = cleaned
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

  return letters.toUpperCase() || "DR";
}

function StatusPill({ previous }) {
  return (
    <span
      className={cx(
        "oc-pill",
        previous ? "oc-pill-previous" : "oc-pill-upcoming"
      )}
    >
      {previous ? "Previous" : "Upcoming"}
    </span>
  );
}

function PrescriptionList({ prescriptions }) {
  if (!prescriptions?.length) {
    return <p className="oc-block-empty">Not recorded</p>;
  }

  return (
    <ul className="oc-rx-list">
      {prescriptions.map((item, index) => {
        const details = [item.dosage, item.frequency, item.duration].filter(
          Boolean
        );

        return (
          <li key={`${item.name}-${index}`} className="oc-rx-item">
            <span className="oc-rx-icon">
              <Pill size={16} aria-hidden="true" />
            </span>

            <div>
              <p className="oc-rx-name">{item.name}</p>
              {details.length > 0 && (
                <p className="oc-rx-detail">{details.join(" · ")}</p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function SummaryBlock({ title, text, className = "" }) {
  return (
    <div className={className}>
      <h4 className="oc-block-title">{title}</h4>
      <p className={cx("oc-block-text", !text && "oc-block-empty")}>
        {text || "Not recorded"}
      </p>
    </div>
  );
}

function AppointmentCard({ item, active, timeZone, onClick, previous = false }) {
  const { appointment, session, doctor } = item;
  const doctorName = doctor?.fullName || `Doctor #${session?.doctorId || ""}`;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx("oc-card", active && "oc-card-active")}
    >
      <span className="oc-card-top">
        <span aria-hidden="true" className="oc-avatar">
          {initialsOf(doctorName)}
        </span>

        <span className="oc-card-body">
          <span className="oc-card-row">
            <strong className="oc-doctor-name">{doctorName}</strong>
            <StatusPill previous={previous} />
          </span>

          <span className="oc-specialty">
            {doctor?.specialisationName || "Online consultation"}
          </span>
        </span>
      </span>

      <span className="oc-meta">
        <CalendarDays size={15} className="oc-meta-icon" aria-hidden="true" />
        <span>
          {session
            ? formatSessionRange(session, timeZone)
            : "Session unavailable"}
        </span>
      </span>

      <span className="oc-meta-row">
        <span>Appointment #{appointment.appointmentNumber}</span>
        <span className="oc-status-tag">
          {readableStatus(appointment.appointmentStatus)}
        </span>
      </span>
    </button>
  );
}

/**
 * Patient online consultation page.
 * Upcoming appointments are always prioritized.
 * Previous appointments remain available as consultation history.
 */
export default function PatientOnlineConsultationPage() {
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patientUserId, setPatientUserId] = useState(null);

  const [selectedId, setSelectedId] = useState("");
  const [consultation, setConsultation] = useState(null);
  const [messages, setMessages] = useState([]);

  const [message, setMessage] = useState("");
  const [timeZone, setTimeZone] = useState("Asia/Colombo");

  const [loading, setLoading] = useState(true);
  const [roomLoading, setRoomLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [doctorTyping, setDoctorTyping] = useState(false);
  const [error, setError] = useState("");

  const realtimeRef = useRef(null);
  const typingTimerRef = useRef(null);
  const messageContainerRef = useRef(null);

  // --------------------------------------------------
  // Load appointments, sessions and doctors
  // --------------------------------------------------

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [appointmentData, sessionData, doctorData, patient] =
          await Promise.all([
            apiFetch("/appointments/mine"),
            apiFetch("/sessions"),
            apiFetch("/doctors/public"),
            apiFetch("/patients/me"),
          ]);

        if (!active) return;

        const allAppointments = Array.isArray(appointmentData)
          ? appointmentData
          : [];
        const allSessions = Array.isArray(sessionData) ? sessionData : [];
        const allDoctors = Array.isArray(doctorData) ? doctorData : [];

        // Keep only appointments belonging to ONLINE sessions.
        // Cancelled appointments are intentionally excluded.
        const onlineAppointments = allAppointments.filter((appointment) => {
          const session = allSessions.find(
            (item) => String(item.id) === String(appointment.sessionId)
          );

          return (
            session?.sessionType === "ONLINE" &&
            appointment.appointmentStatus !== "CANCELLED"
          );
        });

        setAppointments(onlineAppointments);
        setSessions(allSessions);
        setDoctors(allDoctors);

        const browserTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        setTimeZone(patient?.timeZone || browserTimeZone || "Asia/Colombo");
        setPatientUserId(patient?.userId ?? patient?.user?.id ?? null);

        // Read optional appointment ID from URL.
        const queryId =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("appointmentId")
            : null;

        const matchedRecords = onlineAppointments.map((appointment) => {
          const session = allSessions.find(
            (item) => String(item.id) === String(appointment.sessionId)
          );
          const doctor = allDoctors.find(
            (item) => String(item.id) === String(session?.doctorId)
          );
          return { appointment, session, doctor };
        });

        const now = Date.now();

        const upcoming = matchedRecords
          .filter((item) => {
            const start = getSessionStart(item.session);
            return (
              start &&
              start.getTime() > now &&
              UPCOMING_APPOINTMENT_STATUSES.includes(
                item.appointment.appointmentStatus
              )
            );
          })
          .sort(
            (a, b) =>
              getSessionStart(a.session).getTime() -
              getSessionStart(b.session).getTime()
          );

        const previous = matchedRecords
          .filter((item) => {
            const status = item.appointment.appointmentStatus;
            const start = getSessionStart(item.session);
            const sessionHasPassed = start && start.getTime() <= now;
            return (
              PREVIOUS_APPOINTMENT_STATUSES.includes(status) || sessionHasPassed
            );
          })
          .sort((a, b) => {
            const dateA = getSessionStart(a.session)?.getTime() || 0;
            const dateB = getSessionStart(b.session)?.getTime() || 0;
            return dateB - dateA;
          });

        // Upcoming appointment always has priority.
        // An old appointment ID in the URL cannot replace it.
        const requestedAppointment = matchedRecords.find(
          (item) => String(item.appointment.id) === String(queryId)
        );

        const initialAppointment =
          upcoming[0] || requestedAppointment || previous[0] || null;

        setSelectedId(
          initialAppointment ? String(initialAppointment.appointment.id) : ""
        );
      } catch (requestError) {
        if (active) setError(userApiError(requestError));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInitialData();

    return () => {
      active = false;
    };
  }, []);

  // --------------------------------------------------
  // Match appointments with sessions and doctors
  // --------------------------------------------------

  const records = useMemo(() => {
    return appointments.map((appointment) => {
      const session = sessions.find(
        (item) => String(item.id) === String(appointment.sessionId)
      );
      const doctor = doctors.find(
        (item) => String(item.id) === String(session?.doctorId)
      );
      return { appointment, session, doctor };
    });
  }, [appointments, sessions, doctors]);

  const upcomingRecords = useMemo(() => {
    const now = Date.now();

    return records
      .filter((item) => {
        const start = getSessionStart(item.session);
        return (
          start &&
          start.getTime() > now &&
          UPCOMING_APPOINTMENT_STATUSES.includes(
            item.appointment.appointmentStatus
          )
        );
      })
      .sort(
        (a, b) =>
          getSessionStart(a.session).getTime() -
          getSessionStart(b.session).getTime()
      );
  }, [records]);

  const previousRecords = useMemo(() => {
    const now = Date.now();

    return records
      .filter((item) => {
        const status = item.appointment.appointmentStatus;
        const start = getSessionStart(item.session);
        return (
          PREVIOUS_APPOINTMENT_STATUSES.includes(status) ||
          (start && start.getTime() <= now)
        );
      })
      .sort((a, b) => {
        const dateA = getSessionStart(a.session)?.getTime() || 0;
        const dateB = getSessionStart(b.session)?.getTime() || 0;
        return dateB - dateA;
      });
  }, [records]);

  const selected = useMemo(() => {
    return records.find(
      (item) => String(item.appointment.id) === String(selectedId)
    );
  }, [records, selectedId]);

  // --------------------------------------------------
  // Load selected consultation and chat history
  // --------------------------------------------------

  useEffect(() => {
    if (!selectedId || !selected) {
      setConsultation(null);
      setMessages([]);
      setRoomLoading(false);
      return;
    }

    let active = true;
    let retryTimer = null;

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

        setMessages(
          sortMessages(Array.isArray(messageData) ? messageData : [])
        );
      } catch (requestError) {
        if (!active) return;

        // A 404 is expected until the doctor starts this appointment.
        // Keep checking so the patient does not need to refresh manually.
        if (requestError?.status === 404) {
          setConsultation(null);
          retryTimer = window.setTimeout(loadRoom, 5000);
        } else {
          setError(
            userApiError(
              requestError,
              "Unable to load the consultation room."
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
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, [selectedId, selected?.appointment.id]);

  // --------------------------------------------------
  // Real-time connection
  // --------------------------------------------------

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
            if (Object.prototype.hasOwnProperty.call(incoming, "message")) {
              setMessages((current) => {
                const alreadyExists = current.some(
                  (item) => String(item.id) === String(incoming.id)
                );
                if (alreadyExists) return current;
                return sortMessages([...current, incoming]);
              });
              return;
            }

            // Doctor typing indicator
            if (incoming.senderUserId !== undefined) {
              const isDoctor =
                patientUserId != null &&
                String(incoming.senderUserId) !== String(patientUserId);

              if (isDoctor) setDoctorTyping(Boolean(incoming.typing));
            }
          }
        );
      } catch {
        if (active) setConnectionStatus("unavailable");
      }
    }

    setupConnection();

    return () => {
      active = false;

      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }

      unsubscribe();
      realtimeRef.current?.close();
      realtimeRef.current = null;
      setDoctorTyping(false);
    };
  }, [consultation?.id, patientUserId]);

  // --------------------------------------------------
  // Scroll to latest message
  // --------------------------------------------------

  useEffect(() => {
    const container = messageContainerRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [messages, doctorTyping]);

  // --------------------------------------------------
  // Typing notifications and sending
  // --------------------------------------------------

  function stopTyping() {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    if (realtimeRef.current && consultation?.id) {
      try {
        realtimeRef.current.send(`/app/consultations/${consultation.id}/typing`, {
          typing: false,
        });
      } catch {
        // Connection status is displayed separately.
      }
    }
  }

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
        realtimeRef.current.send(`/app/consultations/${consultation.id}/send`, {
          message: text,
        });
      } else {
        const sent = await apiFetch(`/consultations/${consultation.id}/messages`, {
          method: "POST",
          body: JSON.stringify({ message: text }),
        });

        setMessages((current) => {
          const alreadyExists = current.some(
            (item) => String(item.id) === String(sent.id)
          );
          return alreadyExists ? current : sortMessages([...current, sent]);
        });
      }

      setMessage("");
    } catch (requestError) {
      setError(userApiError(requestError));
    } finally {
      setSending(false);
    }
  }

  function updateMessage(event) {
    const value = event.target.value.slice(0, 1000);
    setMessage(value);

    if (!realtimeRef.current || connectionStatus !== "connected" || !consultation) {
      return;
    }

    try {
      realtimeRef.current.send(`/app/consultations/${consultation.id}/typing`, {
        typing: Boolean(value.trim()),
      });

      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);

      if (value.trim()) {
        typingTimerRef.current = setTimeout(() => stopTyping(), 3000);
      }
    } catch {
      // Connection status is displayed separately.
    }
  }

  function connectionLabel() {
    if (connectionStatus === "connected") return "Connected";
    if (connectionStatus === "reconnecting" || connectionStatus === "connecting") {
      return "Reconnecting…";
    }
    return "Offline";
  }

  // --------------------------------------------------
  // Loading state
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="oc-page">
        <div className="oc-container">
          <div className="oc-panel oc-center-state">
            <div className="oc-spinner" />
            <p className="oc-loading-text">Loading your online appointments…</p>
          </div>
        </div>
      </div>
    );
  }

  const connected = connectionStatus === "connected";

  // --------------------------------------------------
  // Main page
  // --------------------------------------------------

  return (
    <div className="oc-page">
      <div className="oc-container">
        <header className="oc-header">
          <div>
            <p className="oc-eyebrow">MediChannel / Patient</p>
            <h1 className="oc-title">Online consultation</h1>
            <p className="oc-subtitle">
              Private chat and consultation records are available only to you
              and your treating doctor.
            </p>
          </div>

          <span className="oc-private-badge">
            <Lock size={14} aria-hidden="true" />
            Private to you and your doctor
          </span>
        </header>

        {error && (
          <div role="alert" className="oc-alert">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError("")}
              className="oc-alert-close"
              aria-label="Dismiss error"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        <section className="oc-panel">
          {records.length === 0 ? (
            <div className="oc-empty-state">
              <span className="oc-empty-icon">
                <MessageSquare size={26} aria-hidden="true" />
              </span>

              <h2 className="oc-section-title" style={{ marginTop: 16 }}>
                No online appointments
              </h2>
              <p className="oc-subtitle" style={{ margin: "8px auto 0" }}>
                Your online consultation appointments will appear here after you
                book an online session.
              </p>

              <Link
                href="/patient/appointments/book_appointment"
                className="oc-cta-btn"
              >
                Book an online appointment
              </Link>
            </div>
          ) : (
            <>
              {/* Sidebar */}
              <aside className="oc-sidebar">
                <div className="oc-section-head">
                  <h2 className="oc-section-title">Upcoming</h2>
                  <span className="oc-count">{upcomingRecords.length}</span>
                </div>

                {upcomingRecords.length === 0 ? (
                  <p className="oc-empty">No upcoming online appointments.</p>
                ) : (
                  <div className="oc-list">
                    {upcomingRecords.map((item) => (
                      <AppointmentCard
                        key={item.appointment.id}
                        item={item}
                        active={String(item.appointment.id) === String(selectedId)}
                        timeZone={timeZone}
                        onClick={() => setSelectedId(String(item.appointment.id))}
                      />
                    ))}
                  </div>
                )}

                <div className="oc-previous-section">
                  <div className="oc-section-head">
                    <h2 className="oc-section-title oc-section-title-muted">
                      Previous
                    </h2>
                    <span className="oc-count oc-count-muted">
                      {previousRecords.length}
                    </span>
                  </div>

                  {previousRecords.length === 0 ? (
                    <p className="oc-empty">No previous online appointments.</p>
                  ) : (
                    <div className="oc-list">
                      {previousRecords.map((item) => (
                        <AppointmentCard
                          key={item.appointment.id}
                          item={item}
                          previous
                          active={String(item.appointment.id) === String(selectedId)}
                          timeZone={timeZone}
                          onClick={() => setSelectedId(String(item.appointment.id))}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </aside>

              {/* Consultation room */}
              <div className="oc-room">
                <div className="oc-room-head">
                  <div className="oc-room-identity">
                    <span aria-hidden="true" className="oc-avatar oc-avatar-lg">
                      {initialsOf(selected?.doctor?.fullName)}
                    </span>

                    <div style={{ minWidth: 0 }}>
                      <h2 className="oc-room-name">
                        {selected?.doctor?.fullName || "Consultation room"}
                      </h2>
                      {selected && (
                        <p className="oc-room-spec">
                          {selected.doctor?.specialisationName || "Online consultation"}
                        </p>
                      )}
                    </div>
                  </div>

                  {consultation && (
                    <span
                      role="status"
                      className={cx("oc-live", connected ? "oc-live-on" : "oc-live-off")}
                    >
                      <span className="oc-dot" />
                      {connectionLabel()}
                    </span>
                  )}
                </div>

                {selected && (
                  <div className="oc-chips">
                    <span className="oc-chip">
                      <Clock size={14} className="oc-meta-icon" aria-hidden="true" />
                      {selected.session
                        ? formatSessionRange(selected.session, timeZone)
                        : "Session unavailable"}
                    </span>
                    <span className="oc-chip">
                      Appointment #{selected.appointment.appointmentNumber}
                    </span>
                  </div>
                )}

                {roomLoading ? (
                  <div className="oc-center-state">
                    <div className="oc-spinner" />
                    <p className="oc-loading-text">Loading consultation room…</p>
                  </div>
                ) : !consultation ? (
                  <div className="oc-waiting">
                    <Clock
                      size={18}
                      className="oc-meta-icon"
                      aria-hidden="true"
                      style={{ marginTop: 2 }}
                    />
                    <div>
                      <p className="oc-waiting-title">Waiting for your doctor</p>
                      <p className="oc-waiting-text">
                        The consultation room opens once your doctor starts this
                        appointment. This page checks again automatically.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Messages */}
                    <div
                      ref={messageContainerRef}
                      aria-label="Consultation messages"
                      className="oc-thread"
                    >
                      {messages.length === 0 ? (
                        <div className="oc-thread-empty">
                          <MessageSquare
                            size={22}
                            className="oc-meta-icon"
                            aria-hidden="true"
                          />
                          <p className="oc-empty-title">
                            {consultation.completedAt
                              ? "No messages were exchanged"
                              : "No messages yet"}
                          </p>
                          <p className="oc-empty-text">
                            {consultation.completedAt
                              ? "This consultation has no chat history."
                              : "Start your conversation with your doctor."}
                          </p>
                        </div>
                      ) : (
                        messages.map((item) => {
                          const isPatient =
                            patientUserId != null &&
                            String(item.senderUserId) === String(patientUserId);

                          return (
                            <div
                              key={item.id}
                              className={cx(
                                "oc-row",
                                isPatient ? "oc-row-patient" : "oc-row-doctor"
                              )}
                            >
                              <div
                                className={cx(
                                  "oc-bubble",
                                  isPatient ? "oc-bubble-patient" : "oc-bubble-doctor"
                                )}
                              >
                                {!isPatient && (
                                  <span className="oc-bubble-label">Doctor</span>
                                )}

                                <p className="oc-bubble-text">{item.message}</p>

                                <time
                                  className={cx(
                                    "oc-bubble-time",
                                    isPatient ? "oc-time-patient" : "oc-time-doctor"
                                  )}
                                >
                                  {item.sentAt
                                    ? formatPatientDate(
                                        item.sentAt,
                                        { dateStyle: "medium", timeStyle: "short" },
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
                        <div className="oc-typing" role="status">
                          <span className="oc-dots" aria-hidden="true">
                            {[0, 1, 2].map((dot) => (
                              <span
                                key={dot}
                                style={{ animationDelay: `${dot * 150}ms` }}
                              />
                            ))}
                          </span>
                          Doctor is typing…
                        </div>
                      )}
                    </div>

                    {/* Composer */}
                    {!consultation.completedAt ? (
                      <form className="oc-composer" onSubmit={sendMessage}>
                        <label htmlFor="consultation-message" className="oc-composer-label">
                          Write a message
                        </label>

                        <div className="oc-composer-row">
                          <input
                            id="consultation-message"
                            className="oc-input"
                            value={message}
                            onChange={updateMessage}
                            maxLength={1000}
                            placeholder="Write a private message…"
                            disabled={sending}
                          />

                          <button
                            type="submit"
                            className="oc-send-btn"
                            disabled={sending || !message.trim()}
                          >
                            <Send size={16} aria-hidden="true" />
                            {sending ? "Sending…" : "Send"}
                          </button>
                        </div>

                        <div className="oc-composer-meta">
                          <span>
                            {connected
                              ? "Live chat connected."
                              : "Chat is not connected. Messages will use the secure API instead."}
                          </span>
                          <span className="oc-counter">{message.length}/1000</span>
                        </div>
                      </form>
                    ) : (
                      <div className="oc-completed">
                        <p className="oc-completed-title">Consultation completed</p>
                        <p className="oc-completed-text">
                          Messaging is disabled for this completed consultation.
                        </p>
                      </div>
                    )}

                    {/* Summary */}
                    {consultation.completedAt && (
                      <section className="oc-summary">
                        <div className="oc-summary-head">
                          <div>
                            <h3 className="oc-summary-title">Consultation summary</h3>
                            <p className="oc-summary-sub">
                              Your recorded consultation details.
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="oc-print-btn oc-no-print"
                          >
                            <Printer size={15} aria-hidden="true" />
                            Print summary
                          </button>
                        </div>

                        <div className="oc-summary-grid">
                          <SummaryBlock
                            title="Diagnosis"
                            text={consultation.diagnosisSummary}
                          />
                          <SummaryBlock title="Medical advice" text={consultation.advice} />
                          <SummaryBlock
                            title="Consultation notes"
                            text={consultation.consultationNotes}
                            className="oc-wide"
                          />

                          <div className="oc-wide">
                            <h4 className="oc-block-title">Prescriptions</h4>
                            <PrescriptionList prescriptions={consultation.prescriptions} />
                          </div>
                        </div>
                      </section>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}