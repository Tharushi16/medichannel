"use client";

import { useEffect, useMemo, useState } from "react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "";

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!API_BASE_URL) {
      setError("The frontend API URL is not configured.");
      return;
    }

    fetch(`${API_BASE_URL}/doctors/active`, { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Unable to load doctors.");
        return response.json();
      })
      .then(setDoctors)
      .catch((requestError) => setError(requestError.message));
  }, []);

  const visibleDoctors = useMemo(() => {
    const normalized = keyword.trim().toLowerCase();
    if (!normalized) return doctors;
    return doctors.filter((doctor) =>
      [doctor.slmcNumber, doctor.qualifications, doctor.bio]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(normalized))
    );
  }, [doctors, keyword]);

  return (
    <main className="mx-auto max-w-5xl p-8">
      <h1 className="text-2xl font-bold">Find a doctor</h1>
      <p className="mt-2 text-slate-600">
        Search active doctors before choosing a session.
      </p>
      <input
        className="mt-6 w-full rounded border px-3 py-2"
        placeholder="Search by SLMC number or qualification"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
      />
      {error && <p className="mt-4 text-red-700">{error}</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {visibleDoctors.map((doctor) => (
          <article className="rounded border p-4" key={doctor.id}>
            <h2 className="font-semibold">Doctor #{doctor.id}</h2>
            <p className="text-sm">SLMC: {doctor.slmcNumber}</p>
            <p className="mt-2 text-sm">{doctor.qualifications}</p>
            <p className="mt-2 text-sm">Fee: {doctor.consultationFee}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
