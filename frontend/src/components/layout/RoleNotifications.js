"use client";

import { useState } from "react";
import { BellShare, MessageCircleCheck, MessageCircleX } from "@deemlol/next-icons";
import { apiFetch, userApiError } from "../../lib/api";

const themes = {
  amber: { panel: "border-amber-200 bg-amber-50", badge: "bg-amber-200 text-amber-900", item: "border-amber-200 bg-white/70" },
  indigo: { panel: "border-indigo-200 bg-indigo-50", badge: "bg-indigo-200 text-indigo-900", item: "border-indigo-200 bg-white/70" }
};

/** Provides a persisted notification bell and an accessible unread-action panel. */
export default function RoleNotifications({ notifications, setNotifications, tone = "indigo" }) {
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [panelError, setPanelError] = useState("");
  const unread = notifications.filter((item) => !item.read);
  const colors = themes[tone] || themes.indigo;

  async function markRead(id) {
    setBusyId(id);
    setPanelError("");
    try {
      await apiFetch(`/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((current) => current.map((item) => item.id === id ? { ...item, read: true } : item));
    } catch (requestError) {
      setPanelError(userApiError(requestError, "Unable to update this notification."));
    } finally {
      setBusyId(null);
    }
  }

  return <div className="relative mb-6 flex justify-end" aria-live="polite">
    <button type="button" className="relative inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50" onClick={() => { setOpen((current) => !current); setPanelError(""); }} aria-expanded={open} aria-controls="role-notification-panel">
      <BellShare size={22} strokeWidth={1.8} aria-hidden="true" />
      <span>Notifications</span>
      <span className={`min-w-6 rounded-full px-2 py-0.5 text-center text-xs font-bold ${unread.length ? colors.badge : "bg-slate-100 text-slate-500"}`}>{unread.length}</span>
    </button>
    {open && <section id="role-notification-panel" className={`absolute right-0 top-14 z-30 w-[min(92vw,40rem)] max-w-xl rounded-2xl border p-5 shadow-xl ${colors.panel}`}>
      <div className="flex items-start justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[0.2em] opacity-70">Action center</p><h2 className="mt-1 text-lg font-semibold">Unread notifications</h2></div>
        <button type="button" className="rounded-lg p-1 text-slate-600 hover:bg-white/70" onClick={() => setOpen(false)} aria-label="Close notifications"><MessageCircleX size={22} strokeWidth={1.8} aria-hidden="true" /></button>
      </div>
      {panelError && <p className="mt-3 rounded-lg bg-rose-100 p-3 text-sm text-rose-700">{panelError}</p>}
      <div className="mt-4 max-h-[min(65vh,32rem)] space-y-3 overflow-y-auto pr-1">
        {unread.map((item) => <article className={`rounded-xl border p-3 ${colors.item}`} key={item.id}>
          <div className="flex items-start justify-between gap-3"><div><strong>{item.title}</strong><p className="mt-1 text-sm text-slate-700">{item.message}</p></div><button type="button" className="shrink-0 rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-100 disabled:cursor-wait disabled:opacity-50" onClick={() => markRead(item.id)} disabled={busyId === item.id} aria-label={`Mark ${item.title} as read`} title="Mark as read"><MessageCircleCheck size={21} strokeWidth={1.8} aria-hidden="true" /></button></div>
        </article>)}
        {unread.length === 0 && <p className="rounded-xl border border-dashed border-current/20 p-4 text-sm text-slate-600">No unread notifications.</p>}
      </div>
    </section>}
  </div>;
}
