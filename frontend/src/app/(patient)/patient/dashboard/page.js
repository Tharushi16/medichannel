"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function PatientDashboard() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include", cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Please sign in to continue.");
        return response.json();
      })
      .then((data) => setUser(data))
      .catch((requestError) => setError(requestError.message));
  }, []);

  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="text-2xl font-bold">Patient dashboard</h1>
      {error && <p className="mt-4 text-red-700">{error}</p>}
      {user && (
        <p className="mt-4 text-slate-700">
          Signed in as {user.email} ({user.role}).
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link className="rounded bg-teal-700 px-4 py-2 text-white" href="/doctors">
          Find a doctor
        </Link>
        <Link className="rounded border px-4 py-2" href="/patient/queue">
          Live queue
        </Link>
        <Link className="rounded border px-4 py-2" href="/appointments">
          My appointments
        </Link>
      </div>
    </main>
  );
}
