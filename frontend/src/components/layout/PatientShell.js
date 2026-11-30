"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState } from "react";
import { apiFetch, userApiError } from "../../lib/api";
import LogoutButton from "./LogoutButton";

const LINKS = [
  ["Dashboard", "/patient/dashboard"],
  ["Book appointment", "/patient/appointments/book_appointment"],
  ["Appointments & history", "/patient/appointments/appointments_history"],
  ["Live queue", "/patient/queue"],
  ["Online consultation", "/patient/online_consult"],
  ["Feedback", "/patient/feedback"],
  ["My profile", "/patient/profile"],
  ["Hospital notices", "/notices"]
];

const PatientTimeZoneContext = createContext(null);

/** Lets patient pages format persisted timestamps with the timezone saved on the account. */
export function usePatientTimeZone() {
  const contextZone = useContext(PatientTimeZoneContext);
  const browserZone = typeof Intl === "undefined" ? "UTC" : Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const [timeZone, setTimeZone] = useState(contextZone || browserZone);

  useEffect(() => {
    if (contextZone) {
      setTimeZone(contextZone);
      return undefined;
    }

    // Page components call this hook above PatientShell in the render tree, so
    // load the authenticated preference here as well as in the shell provider.
    let active = true;
    apiFetch("/auth/me").then((account) => {
      if (active) setTimeZone(account.timeZone || browserZone);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [contextZone, browserZone]);

  return timeZone;
}

/** Provides one consistent patient navigation and obtains the displayed name from the authenticated API. */
export default function PatientShell({ children, title, subtitle }) {
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // The name is loaded from the HTTP-only authenticated session; it is never
    // taken from a hardcoded browser fixture.
    apiFetch("/auth/me").then(setUser).catch((requestError) => setError(userApiError(requestError, "")));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      <aside className="w-full shrink-0 bg-slate-950 text-white md:fixed md:inset-y-0 md:w-64">
        <div className="flex min-h-16 items-center gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500 text-xl font-bold">M</div>
          <div><p className="font-semibold">MediChannel</p><p className="text-xs uppercase tracking-[0.2em] text-teal-200">Patient portal</p></div>
        </div>
        <nav className="flex gap-1 overflow-x-auto p-3 md:block md:space-y-1">
          {LINKS.map(([label, href]) => <Link key={href} href={href} className="block whitespace-nowrap rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-white/10 hover:text-white">{label}</Link>)}
        </nav>
        <div className="border-t border-white/10 p-4 md:absolute md:bottom-0 md:left-0 md:right-0">
          <LogoutButton className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-200 hover:bg-rose-500/20" />
        </div>
      </aside>
      <PatientTimeZoneContext.Provider value={user?.timeZone || "UTC"}>
      <main className="min-h-screen w-full p-5 md:ml-64 md:p-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">MediChannel / Patient</p><h1 className="mt-2 text-3xl font-semibold text-slate-950">{title}</h1>{subtitle && <p className="mt-1 text-slate-500">{subtitle}</p>}</div>
          <div className="text-right text-sm text-slate-500">{error ? "" : user ? `Signed in as ${user.fullName}` : "Loading account..."}</div>
        </header>
        {children}
      </main>
      </PatientTimeZoneContext.Provider>
    </div>
  );
}
