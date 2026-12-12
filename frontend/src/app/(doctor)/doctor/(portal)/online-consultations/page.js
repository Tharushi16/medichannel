"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { MessageMinus, MessagePlus } from "@deemlol/next-icons";
import { Lock, Send } from "lucide-react";
import {
  apiFetch,
  userApiError,
} from "../../../../../lib/api";
import { formatPatientDate } from "../../../../../lib/patient";
import { connectRealtime } from "../../../../../lib/realtime";
import "./online-consultations.css";

const emptyMedication = () => ({
  name: "",
  dosage: "",
  frequency: "",
  duration: "",
});

/** "Nimal Perera" -> "NP" for avatar circles. */
function initialsOf(name = "") {
  const letters = name
    .replace(/^dr\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

  return letters.toUpperCase() || "P";
}

/** "IN_CONSULTATION" -> "In consultation". */
function labelStatus(status) {
  const text = String(status || "").replaceAll("_", " ").toLowerCase();

  return text
    ? text.charAt(0).toUpperCase() + text.slice(1)
    : "Booked";
}

export default function OnlineConsultationsPage() {
  const [patients, setPatients] = useState([]);
  const [selected, setSelected] = useState(null);
  const [consultation, setConsultation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [medications, setMedications] = useState([emptyMedication()]);
  const [noMedication, setNoMedication] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [connectionStatus, setConnectionStatus] =
    useState("disconnected");
  const [typing, setTyping] = useState(false);

  // The signed-in doctor's own user id. The server echoes every chat and
  // typing event to the whole topic, so this separates "mine" from "patient".
  const [doctorUserId, setDoctorUserId] = useState(null);
  const [doctorTimeZone, setDoctorTimeZone] = useState(undefined);

  const realtimeRef = useRef(null);
  const typingTimerRef = useRef(null);
  const messageListRef = useRef(null);

  const isCompleted = Boolean(consultation?.completedAt);

  // --------------------------------------------------
  // Signed-in doctor
  // --------------------------------------------------

  useEffect(() => {
    let active = true;

    apiFetch("/auth/me")
      .then((account) => {
        if (!active) return;
        setDoctorUserId(account?.id ?? null);
        setDoctorTimeZone(account?.timeZone || undefined);
      })
      .catch(() => {
        // Messages still render; they just cannot be told apart by sender.
      });

    return () => {
      active = false;
    };
  }, []);

  // --------------------------------------------------
  // Appointment list (debounced search)
  // --------------------------------------------------

  const loadPatients = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const query = search.trim()
        ? `?search=${encodeURIComponent(search.trim())}`
        : "";

      const data = await apiFetch(`/doctor/patients${query}`);

      setPatients(
        (Array.isArray(data) ? data : []).filter(
          (patient) => patient.sessionType === "ONLINE"
        )
      );
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to load online appointments."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(loadPatients, 250);
    return () => clearTimeout(timer);
  }, [loadPatients]);

  // --------------------------------------------------
  // Open a patient's consultation (if one has been opened)
  // --------------------------------------------------

  const loadConsultation = useCallback(async (patient) => {
    setSelected(patient);
    setConsultation(null);
    setMessages([]);
    setError("");
    setSuccess("");
    setDiagnosis("");
    setNotes("");
    setMedications([emptyMedication()]);
    setNoMedication(false);

    try {
      const record = await apiFetch(
        `/doctor/appointments/${patient.appointmentId}/consultation`
      );

      setConsultation(record);
      setDiagnosis(record.diagnosisSummary || "");
      setNotes(record.consultationNotes || "");
      setMedications(
        record.prescriptions?.length
          ? record.prescriptions
          : [emptyMedication()]
      );
      setNoMedication(
        Boolean(record.completedAt && !record.prescriptions?.length)
      );

      const history = await apiFetch(
        `/doctor/consultations/${record.id}/messages`
      );

      setMessages(Array.isArray(history) ? history : []);
    } catch (requestError) {
      // 404 means the room has not been opened yet, which is expected.
      if (requestError?.status !== 404) {
        setError(
          userApiError(
            requestError,
            "Unable to load the consultation room."
          )
        );
      }
    }
  }, []);

  // --------------------------------------------------
  // Real-time chat for the open consultation
  // --------------------------------------------------

  useEffect(() => {
    if (!consultation?.id) return undefined;

    let active = true;
    let unsubscribe = () => {};
    let pollTimer = null;

    connectRealtime({
      onStatus: (status) => {
        if (active) setConnectionStatus(status);
      },
    })
      .then((client) => {
        if (!active) {
          client.close();
          return;
        }

        realtimeRef.current = client;

        unsubscribe = client.subscribe(
          `/topic/consultations/${consultation.id}`,
          (incoming) => {
            if (!active || !incoming) return;

            if (
              Object.prototype.hasOwnProperty.call(
                incoming,
                "message"
              )
            ) {
              setMessages((current) =>
                current.some(
                  (item) => String(item.id) === String(incoming.id)
                )
                  ? current
                  : [...current, incoming]
              );
              return;
            }

            // Typing events from this doctor's own keyboard are ignored.
            if (incoming.senderUserId !== undefined) {
              const isOwnEvent =
                doctorUserId != null &&
                String(incoming.senderUserId) ===
                  String(doctorUserId);

              if (!isOwnEvent) {
                setTyping(Boolean(incoming.typing));
              }
            }
          }
        );
      })
      .catch(() => {
        if (!active) return;

        setConnectionStatus("unavailable");

        // Live chat is unavailable, so refresh the history on a timer instead.
        pollTimer = setInterval(async () => {
          try {
            const latest = await apiFetch(
              `/doctor/consultations/${consultation.id}/messages`
            );

            if (active && Array.isArray(latest)) {
              setMessages(latest);
            }
          } catch {
            // Keep the current chat visible during a transient failure.
          }
        }, 3000);
      });

    return () => {
      active = false;
      unsubscribe();
      realtimeRef.current?.close();
      realtimeRef.current = null;

      if (typingTimerRef.current) {
        window.clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }

      if (pollTimer) clearInterval(pollTimer);
      setTyping(false);
    };
  }, [consultation?.id, doctorUserId]);

  // Keep the newest message in view.
  useEffect(() => {
    const list = messageListRef.current;

    if (list) {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages, typing]);

  // --------------------------------------------------
  // Start the consultation (queue-order checks stay on the server path)
  // --------------------------------------------------

  async function startConsultation() {
    if (!selected) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      // Read the persisted state; do not trust the list loaded earlier.
      const appointment = await apiFetch(
        `/appointments/${selected.appointmentId}`
      );

      if (appointment.appointmentStatus !== "IN_CONSULTATION") {
        let session = await apiFetch(
          `/sessions/${appointment.sessionId}`
        );

        // Start an OPEN session before calling its next patient.
        if (session.status === "OPEN") {
          session = await apiFetch(
            `/sessions/${appointment.sessionId}/start`,
            { method: "PATCH" }
          );
        }

        if (session.status !== "IN_PROGRESS") {
          throw new Error(
            `This session cannot start a consultation. Current session status: ${session.status}.`
          );
        }

        const sessionAppointments = await apiFetch(
          `/appointments/session/${appointment.sessionId}`
        );

        const eligibleStatus =
          session.sessionType === "PHYSICAL" ? "ARRIVED" : "BOOKED";

        const nextAppointment = (sessionAppointments || [])
          .filter(
            (item) => item.appointmentStatus === eligibleStatus
          )
          .filter(
            (item) =>
              Number(item.appointmentNumber) >
              Number(session.nowServingNumber || 0)
          )
          .sort(
            (a, b) =>
              Number(a.appointmentNumber) -
              Number(b.appointmentNumber)
          )[0];

        if (
          !nextAppointment ||
          String(nextAppointment.id) !== String(appointment.id)
        ) {
          throw new Error(
            nextAppointment
              ? `Please call the next patient first: appointment #${nextAppointment.appointmentNumber}.`
              : "There are no eligible patients waiting in this session."
          );
        }

        await apiFetch(`/sessions/${appointment.sessionId}/next`, {
          method: "PATCH",
        });
      }

      const record = await apiFetch(
        `/doctor/appointments/${selected.appointmentId}/consultation/open`,
        { method: "POST" }
      );

      setConsultation(record);
      setSuccess("Consultation room opened. The patient can now join the chat.");
      await loadPatients();
    } catch (requestError) {
      setError(
        userApiError(
          requestError,
          "Unable to start the online consultation."
        )
      );
    } finally {
      setBusy(false);
    }
  }

  // --------------------------------------------------
  // Chat
  // --------------------------------------------------

  function stopTyping() {
    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    try {
      realtimeRef.current?.send(
        `/app/consultations/${consultation.id}/typing`,
        { typing: false }
      );
    } catch {
      // Connection status is shown in the room header.
    }
  }

  async function sendMessage(event) {
    event.preventDefault();

    const text = message.trim();

    if (!consultation?.id || !text || isCompleted) return;

    setBusy(true);
    setError("");

    try {
      if (realtimeRef.current) {
        realtimeRef.current.send(
          `/app/consultations/${consultation.id}/send`,
          { message: text }
        );
        stopTyping();
      } else {
        const sent = await apiFetch(
          `/doctor/consultations/${consultation.id}/messages`,
          {
            method: "POST",
            body: JSON.stringify({ message: text }),
          }
        );

        setMessages((current) =>
          current.some((item) => String(item.id) === String(sent.id))
            ? current
            : [...current, sent]
        );
      }

      setMessage("");
    } catch (requestError) {
      setError(
        userApiError(requestError, "Unable to send the message.")
      );
    } finally {
      setBusy(false);
    }
  }

  function updateMessage(event) {
    const value = event.target.value.slice(0, 1000);
    const client = realtimeRef.current;

    setMessage(value);

    if (!client || !consultation?.id) return;

    try {
      client.send(`/app/consultations/${consultation.id}/typing`, {
        typing: Boolean(value.trim()),
      });
    } catch {
      // Connection status is shown in the room header.
    }

    // Stop the "typing" signal after a short pause, as the patient page does.
    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
    }

    if (value.trim()) {
      typingTimerRef.current = window.setTimeout(stopTyping, 3000);
    }
  }

  // --------------------------------------------------
  // Medical record
  // --------------------------------------------------

  async function saveMedicalDetails(complete) {
    if (!selected || !consultation?.id) return;

    const medicationIncomplete =
      !noMedication &&
      medications.some(
        (item) =>
          !item.name.trim() ||
          !item.dosage.trim() ||
          !item.frequency.trim() ||
          !item.duration.trim()
      );

    if (!diagnosis.trim() || !notes.trim() || medicationIncomplete) {
      setError(
        "Diagnosis and consultation notes are required. Complete every medication field or select consultation only."
      );
      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const record = await apiFetch(
        `/doctor/appointments/${selected.appointmentId}/consultation`,
        {
          method: "PUT",
          body: JSON.stringify({
            diagnosisSummary: diagnosis,
            advice:
              "Online consultation advice recorded in the consultation notes.",
            prescriptions: noMedication ? [] : medications,
            consultationNotes: notes,
            complete,
          }),
        }
      );

      setConsultation(record);
      setSuccess(
        complete
          ? "Consultation completed and saved securely."
          : "Medical details saved securely."
      );
      await loadPatients();
    } catch (requestError) {
      setError(
        userApiError(requestError, "Unable to save medical details.")
      );
    } finally {
      setBusy(false);
    }
  }

  function changeMedication(index, event) {
    // Each row is independent, so adding a second medicine never overwrites the first.
    const { name, value } = event.target;

    setMedications((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [name]: value } : item
      )
    );
  }

  function addMedication() {
    setMedications((current) => [...current, emptyMedication()]);
  }

  function removeMedication(index) {
    // Keep one row so an empty prescription cannot be submitted by accident.
    setMedications((current) =>
      current.length === 1
        ? current
        : current.filter((_, itemIndex) => itemIndex !== index)
    );
  }

  function roomStatus() {
    if (isCompleted) {
      return { label: "Consultation completed", tone: "is-done" };
    }

    if (connectionStatus === "connected") {
      return { label: "Live chat connected", tone: "is-live" };
    }

    if (
      connectionStatus === "reconnecting" ||
      connectionStatus === "connecting"
    ) {
      return { label: "Reconnecting…", tone: "is-wait" };
    }

    if (connectionStatus === "unavailable") {
      return { label: "Live chat unavailable", tone: "is-wait" };
    }

    return { label: "Connecting…", tone: "is-wait" };
  }

  const status = roomStatus();

  return (
    <main className="online-page">
      <header className="online-header">
        <div>
          <p className="online-label">MediChannel / Doctor</p>
          <h1>Online consultations</h1>
          <p className="online-subtitle">
            Open a secure room for each online appointment, chat
            privately with the patient and record medical details.
          </p>
        </div>

        <Link href="/doctor/dashboard" className="back-button">
          Back to dashboard
        </Link>
      </header>

      {error && (
        <div className="online-alert online-alert--error" role="alert">
          <span>{error}</span>

          <button type="button" onClick={loadPatients}>
            Retry
          </button>
        </div>
      )}

      {success && (
        <div className="online-alert online-alert--success" role="status">
          <span>{success}</span>
        </div>
      )}

      <section className="online-layout">
        {/* Appointment list */}
        <aside
          className="online-patient-list"
          aria-label="Online appointments"
        >
          <div className="online-list-header">
            <div className="online-list-title">
              <h2>Online appointments</h2>

              <span className="online-count">{patients.length}</span>
            </div>

            <input
              type="search"
              aria-label="Search patients"
              placeholder="Search by patient name"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="online-list-body">
            {loading ? (
              <p className="online-muted">Loading appointments…</p>
            ) : patients.length === 0 ? (
              <p className="online-muted">
                No online appointments found.
              </p>
            ) : (
              patients.map((patient) => {
                const isSelected =
                  selected?.appointmentId === patient.appointmentId;

                return (
                  <button
                    type="button"
                    key={patient.appointmentId}
                    className={`online-patient-item${
                      isSelected ? " is-selected" : ""
                    }`}
                    aria-pressed={isSelected}
                    onClick={() => loadConsultation(patient)}
                  >
                    <span
                      className="online-avatar"
                      aria-hidden="true"
                    >
                      {initialsOf(patient.name)}
                    </span>

                    <span className="online-patient-main">
                      <strong>{patient.name}</strong>

                      <span>
                        {patient.sessionDate} ·{" "}
                        {patient.appointmentTime}
                      </span>
                    </span>

                    <span className="online-patient-meta">
                      <span className="online-number">
                        #{patient.appointmentNumber}
                      </span>

                      <span className="online-status">
                        {labelStatus(patient.status)}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Consultation room */}
        <section className="online-room">
          {!selected ? (
            <div className="online-empty">
              <h2>Select an online appointment</h2>

              <p>
                Choose a patient to open their secure consultation
                room.
              </p>
            </div>
          ) : (
            <>
              <div className="online-room-header">
                <div className="online-room-title">
                  <span
                    className="online-avatar online-avatar--lg"
                    aria-hidden="true"
                  >
                    {initialsOf(selected.name)}
                  </span>

                  <div>
                    <h2>{selected.name}</h2>

                    <p>
                      Appointment #{selected.appointmentNumber} ·{" "}
                      {selected.sessionDate}{" "}
                      {selected.appointmentTime}
                    </p>
                  </div>
                </div>

                <div className="online-room-actions">
                  {consultation && (
                    <span
                      className={`online-chip ${status.tone}`}
                      role="status"
                    >
                      {status.label}
                    </span>
                  )}

                  {!consultation && (
                    <button
                      type="button"
                      className="start-button"
                      disabled={busy}
                      onClick={startConsultation}
                    >
                      {busy ? "Opening…" : "Start consultation"}
                    </button>
                  )}
                </div>
              </div>

              {!consultation ? (
                <div className="online-empty online-empty--inline">
                  <h3>Room not open yet</h3>

                  <p>
                    Start the consultation when this patient is next
                    in the queue. The chat and medical form open once
                    the room is ready.
                  </p>
                </div>
              ) : (
                <div className="consultation-grid">
                  {/* Chat */}
                  <section className="consultation-card">
                    <div className="card-heading">
                      <h3>Private chat</h3>
                    </div>

                    <div
                      ref={messageListRef}
                      className="chat-messages"
                      aria-label="Consultation messages"
                    >
                      {messages.length === 0 ? (
                        <p className="chat-empty">
                          No messages yet. Say hello to start the
                          conversation.
                        </p>
                      ) : (
                        messages.map((item) => {
                          const mine =
                            doctorUserId != null &&
                            String(item.senderUserId) ===
                              String(doctorUserId);

                          return (
                            <div
                              key={item.id}
                              className={`chat-row${
                                mine ? " is-mine" : ""
                              }`}
                            >
                              <div className="chat-bubble">
                                {!mine && (
                                  <span className="chat-sender">
                                    {selected.name}
                                  </span>
                                )}

                                <p>
                                  {item.message ||
                                    "Encrypted message unavailable"}
                                </p>

                                {item.sentAt && (
                                  <time dateTime={item.sentAt}>
                                    {formatPatientDate(
                                      item.sentAt,
                                      {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                      },
                                      doctorTimeZone
                                    )}
                                  </time>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}

                      {typing && (
                        <p className="typing-indicator" role="status">
                          {selected.name} is typing…
                        </p>
                      )}
                    </div>

                    {isCompleted ? (
                      <p className="chat-closed">
                        This consultation is complete, so chat is
                        closed.
                      </p>
                    ) : (
                      <form
                        className="chat-form"
                        onSubmit={sendMessage}
                      >
                        <label
                          htmlFor="doctor-chat-message"
                          className="visually-hidden"
                        >
                          Message to patient
                        </label>

                        <input
                          id="doctor-chat-message"
                          required
                          maxLength={1000}
                          value={message}
                          onChange={updateMessage}
                          placeholder="Type a message…"
                          autoComplete="off"
                        />

                        <button
                          type="submit"
                          disabled={busy || !message.trim()}
                        >
                          <Send size={15} aria-hidden="true" />
                          Send
                        </button>
                      </form>
                    )}

                    <p className="chat-note">
                      <Lock size={12} aria-hidden="true" />
                      Private to you and this patient.
                    </p>
                  </section>

                  {/* Medical record */}
                  <form
                    className="consultation-card medical-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      saveMedicalDetails(false);
                    }}
                  >
                    <div className="card-heading">
                      <h3>Medical notes</h3>

                      {isCompleted && (
                        <span className="online-chip is-done">
                          Locked
                        </span>
                      )}
                    </div>

                    <div className="field">
                      <label htmlFor="online-diagnosis">
                        Diagnosis *
                      </label>

                      <textarea
                        id="online-diagnosis"
                        required
                        rows={3}
                        maxLength={5000}
                        value={diagnosis}
                        onChange={(event) =>
                          setDiagnosis(event.target.value)
                        }
                        disabled={isCompleted}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="online-notes">
                        Consultation notes *
                      </label>

                      <textarea
                        id="online-notes"
                        required
                        rows={5}
                        maxLength={20000}
                        value={notes}
                        onChange={(event) =>
                          setNotes(event.target.value)
                        }
                        disabled={isCompleted}
                      />
                    </div>

                    <div className="prescription-heading">
                      <div>
                        <h3>Prescriptions</h3>

                        <p>
                          Add medicine only when the patient needs a
                          prescription.
                        </p>
                      </div>

                      <button
                        type="button"
                        className="add-medication-button"
                        onClick={addMedication}
                        disabled={isCompleted || noMedication}
                      >
                        <MessagePlus size={17} />
                        Add medication
                      </button>
                    </div>

                    <label className="consultation-only-option">
                      <input
                        type="checkbox"
                        checked={noMedication}
                        onChange={(event) => {
                          const checked = event.target.checked;

                          setNoMedication(checked);

                          if (!checked && !medications.length) {
                            setMedications([emptyMedication()]);
                          }
                        }}
                        disabled={isCompleted}
                      />

                      <span>
                        Consultation only — no medication prescribed
                      </span>
                    </label>

                    {!noMedication &&
                      medications.map((medication, index) => (
                        <div
                          className="medication-card"
                          key={`online-medication-${index}`}
                        >
                          <div className="medication-card-header">
                            <strong>Medication {index + 1}</strong>

                            {medications.length > 1 && (
                              <button
                                type="button"
                                className="remove-medication-button"
                                onClick={() =>
                                  removeMedication(index)
                                }
                                disabled={isCompleted}
                              >
                                <MessageMinus size={16} />
                                Remove
                              </button>
                            )}
                          </div>

                          <div className="medication-fields">
                            <div className="field">
                              <label
                                htmlFor={`online-medication-name-${index}`}
                              >
                                Medication name *
                              </label>

                              <input
                                id={`online-medication-name-${index}`}
                                name="name"
                                required
                                maxLength={500}
                                value={medication.name}
                                onChange={(event) =>
                                  changeMedication(index, event)
                                }
                                disabled={isCompleted}
                              />
                            </div>

                            <div className="field">
                              <label
                                htmlFor={`online-medication-dosage-${index}`}
                              >
                                Dosage *
                              </label>

                              <input
                                id={`online-medication-dosage-${index}`}
                                name="dosage"
                                required
                                maxLength={200}
                                value={medication.dosage}
                                onChange={(event) =>
                                  changeMedication(index, event)
                                }
                                disabled={isCompleted}
                              />
                            </div>

                            <div className="field">
                              <label
                                htmlFor={`online-medication-frequency-${index}`}
                              >
                                Frequency *
                              </label>

                              <input
                                id={`online-medication-frequency-${index}`}
                                name="frequency"
                                required
                                maxLength={200}
                                value={medication.frequency}
                                onChange={(event) =>
                                  changeMedication(index, event)
                                }
                                disabled={isCompleted}
                              />
                            </div>

                            <div className="field">
                              <label
                                htmlFor={`online-medication-duration-${index}`}
                              >
                                Duration *
                              </label>

                              <input
                                id={`online-medication-duration-${index}`}
                                name="duration"
                                required
                                maxLength={200}
                                value={medication.duration}
                                onChange={(event) =>
                                  changeMedication(index, event)
                                }
                                disabled={isCompleted}
                              />
                            </div>
                          </div>
                        </div>
                      ))}

                    <div className="online-form-actions">
                      <button
                        type="submit"
                        className="save-btn"
                        disabled={busy || isCompleted}
                      >
                        Save details
                      </button>

                      <button
                        type="button"
                        className="end-btn"
                        disabled={busy || isCompleted}
                        onClick={() => saveMedicalDetails(true)}
                      >
                        End consultation
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </section>
      </section>
    </main>
  );
}