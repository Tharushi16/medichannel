'use client';
import { useState, useEffect } from 'react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '';
const QUEUE_WS_URL = process.env.NEXT_PUBLIC_QUEUE_WS_URL || '';

export default function PatientAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [liveQueue, setLiveQueue] = useState({});

  useEffect(() => {
    fetchAppointments();
    // Do not connect to a hardcoded production host. Until the backend
    // WebSocket endpoint exists, an empty URL keeps this page API-only.
    const ws = QUEUE_WS_URL ? new WebSocket(QUEUE_WS_URL) : null;
    if (ws) {
      ws.onmessage = (event) => {
        const update = JSON.parse(event.data);
        setLiveQueue((prev) => ({ ...prev, [update.sessionId]: update.nowServing }));
      };
    }
    return () => ws?.close();
  }, []);

  const fetchAppointments = async () => {
    if (!API_BASE_URL) return;
    const res = await fetch(`${API_BASE_URL}/appointments/mine`, {
      credentials: 'include',
      cache: 'no-store'
    });
    if (!res.ok) return;
    const data = await res.json();
    setAppointments(data);
  };

  const handleCancel = async (appointmentId) => {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;
    const res = await fetch(`${API_BASE_URL}/appointments/${appointmentId}/cancel`, {
      method: 'PATCH',
      credentials: 'include'
    });
    if (res.ok) fetchAppointments();
  };

  return (
    <div className="container">
      <h1>My Appointments & Live Queue</h1>
      {appointments.map((apt) => {
        const currentServing = liveQueue[apt.sessionId] || apt.nowServing || 1;
        const patientsAhead = Math.max(0, apt.appointmentNumber - currentServing);

        return (
          <div key={apt.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <h3>{apt.doctorName} ({apt.specialisation})</h3>
                <p>Date: {apt.date} | Time: {apt.time}</p>
                <span className={`badge ${apt.type === 'PHYSICAL' ? 'badge-physical' : 'badge-online'}`}>{apt.type}</span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <h2 style={{ color: 'var(--primary)', margin: 0 }}>My No: #{apt.appointmentNumber}</h2>
                <p style={{ margin: '0.2rem 0' }}>Now Serving: <strong>#{currentServing}</strong></p>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Patients ahead of you: <strong>{patientsAhead}</strong></p>
              </div>
            </div>
            
            <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
              {apt.type === 'ONLINE' && apt.status === 'IN_CONSULTATION' && (
                <a href={`/consultation/${apt.id}`}><button className="btn-primary">Join Online Chat Room</button></a>
              )}
              {apt.status === 'BOOKED' && (
                <button onClick={() => handleCancel(apt.id)} style={{ background: 'var(--error)', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', cursor: 'pointer' }}>
                  Cancel Appointment
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
