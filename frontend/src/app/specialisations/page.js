"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, userApiError } from "../../lib/api";

/** Shows active specialisations from the public hospital API. */
export default function PublicSpecialisationsPage() {
  const [specialisations, setSpecialisations] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/specialisations")
      .then((items) => setSpecialisations((items || []).filter((item) => item.isActive !== false)))
      .catch((requestError) => setError(userApiError(requestError, "Unable to load specialisations.")));
  }, []);

  return <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900"><div className="mx-auto max-w-6xl"><Link href="/" className="text-sm font-semibold text-teal-700">← MediChannel home</Link><h1 className="mt-3 text-3xl font-bold">Medical specialisations</h1><p className="mt-2 text-slate-600">Explore the care areas currently offered by MediChannel.</p>{error && <p role="alert" className="mt-5 rounded-lg bg-rose-50 p-4 text-rose-700">{error}</p>}{!error && specialisations.length === 0 ? <p className="mt-6 rounded-2xl bg-white p-6 text-slate-600">No specialisations are currently available.</p> : <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{specialisations.map((item) => <article key={item.id} className="rounded-2xl border bg-white p-5 shadow-sm"><h2 className="text-xl font-semibold">{item.name}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{item.description || "Consultants are available through the MediChannel booking schedule."}</p><Link href={`/doctors?specialisationId=${item.id}`} className="mt-4 inline-block font-semibold text-teal-700">Find doctors →</Link></article>)}</div>}</div></main>;
}
