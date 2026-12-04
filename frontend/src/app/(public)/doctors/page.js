"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, userApiError } from "../../../lib/api";

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [specialisationId, setSpecialisationId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    // Use the same-origin proxy and the public DTO so encrypted database
    // columns never reach the browser.
    apiFetch("/doctors/public")
      .then(setDoctors)
      .catch((requestError) => setError(userApiError(requestError, "Unable to load doctors.")));
    setSpecialisationId(new URLSearchParams(window.location.search).get("specialisationId") || "");
  }, []);

  const visibleDoctors = useMemo(() => {
    const normalized = keyword.trim().toLowerCase();
    return doctors.filter((doctor) => (!specialisationId || String(doctor.specialisationId) === specialisationId) &&
      (!normalized || [doctor.fullName, doctor.specialisationName, doctor.qualifications, doctor.bio]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(normalized)))
    );
  }, [doctors, keyword, specialisationId]);

  return (
    <main className="mx-auto max-w-5xl p-8">
      <h1 className="text-2xl font-bold">Find a doctor</h1>
      <p className="mt-2 text-slate-600">
        Search active doctors before choosing a session.
      </p>
      <input
        className="mt-6 w-full rounded border px-3 py-2"
        placeholder="Search by doctor name, specialisation, or qualification"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
      />
      {error && <p className="mt-4 text-red-700">{error}</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {visibleDoctors.map((doctor) => (
          <article className="rounded border p-4" key={doctor.id}>
            <h2 className="font-semibold">{doctor.fullName}</h2>
            <p className="text-sm">{doctor.specialisationName} · {doctor.experienceYears} years' experience</p>
            <p className="mt-2 text-sm">{doctor.qualifications}</p>
            <p className="mt-2 text-sm">Fee: {doctor.consultationFee}</p>
            <Link className="mt-4 inline-block rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white" href={`/patient/appointments/book_appointment?doctorId=${doctor.id}`}>Choose a session</Link>
          </article>
        ))}
      </div>
    </main>
  );
}
