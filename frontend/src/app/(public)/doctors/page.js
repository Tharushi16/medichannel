
"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { apiFetch, userApiError } from "../../../lib/api";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky focus-visible:ring-offset-2";

const staffRoles = [
  { label: "Administrator", href: "/admin/login" },
  { label: "Hospital Manager", href: "/manager/login" },
  { label: "Doctor", href: "/doctor/login" },
  { label: "Cashier", href: "/cashier/login" },
  { label: "Pharmacy Staff", href: "/pharmacy/login" },
];

function StaffLoginLinks({ mobile = false }) {
  return (
    <>
      {staffRoles.map((staff) => (
        <Link
          key={staff.href}
          href={staff.href}
          className={
            mobile
              ? "block rounded-lg px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-soft hover:text-deep-teal"
              : "flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 transition hover:bg-soft hover:text-deep-teal"
          }
        >
          {staff.label}
          {!mobile && <span>→</span>}
        </Link>
      ))}
    </>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-3 sm:px-8 lg:px-10">
        <Link href="/" aria-label="MediChannel home" className="shrink-0">
          <Image
            src="/Images/medichannel-logo.png"
            alt="MediChannel"
            width={280}
            height={90}
            priority
            className="h-11 w-auto object-contain"
          />
        </Link>

        <nav className="hidden items-center gap-8 lg:flex">
          <Link
            href="/"
            className="text-sm font-medium text-slate-600 hover:text-deep-teal"
          >
            Home
          </Link>

          <Link
            href="/doctors"
            className="text-sm font-semibold text-navy"
          >
            Find a doctor
          </Link>

          <Link
            href="/#services"
            className="text-sm font-medium text-slate-600 hover:text-deep-teal"
          >
            Our services
          </Link>

          <Link
            href="/#how-it-works"
            className="text-sm font-medium text-slate-600 hover:text-deep-teal"
          >
            How it works
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {/* Desktop staff login dropdown */}
          <details className="group relative hidden sm:block">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-navy transition hover:bg-soft">
              Staff Login
              <span className="text-xs transition-transform group-open:rotate-180">
                ▼
              </span>
            </summary>

            <div className="absolute right-0 top-full z-50 mt-3 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              <p className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Select your staff role
              </p>

              <StaffLoginLinks />
            </div>
          </details>

          <Link
            href="/patient/login"
            className="rounded-xl bg-deep-teal px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#005A6B]"
          >
            Patient Login
          </Link>
        </div>
      </div>

      {/* Mobile navigation */}
      <nav className="flex gap-2 overflow-x-auto border-t border-slate-100 px-5 py-2.5 lg:hidden">
        <Link
          href="/"
          className="shrink-0 rounded-full bg-soft px-4 py-2 text-xs font-semibold text-navy"
        >
          Home
        </Link>

        <Link
          href="/doctors"
          className="shrink-0 rounded-full bg-teal/10 px-4 py-2 text-xs font-semibold text-deep-teal"
        >
          Find a doctor
        </Link>

        <details className="group relative shrink-0">
          <summary className="cursor-pointer list-none rounded-full bg-soft px-4 py-2 text-xs font-semibold text-navy">
            Staff Login ▼
          </summary>

          <div className="absolute left-0 top-full z-50 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
            <StaffLoginLinks mobile />
          </div>
        </details>
      </nav>
    </header>
  );
}

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [specialisationId, setSpecialisationId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/doctors/public")
      .then(setDoctors)
      .catch((requestError) =>
        setError(userApiError(requestError, "Unable to load doctors."))
      )
      .finally(() => setLoading(false));

    setSpecialisationId(
      new URLSearchParams(window.location.search).get("specialisationId") || ""
    );
  }, []);

  const visibleDoctors = useMemo(() => {
    const normalized = keyword.trim().toLowerCase();

    return doctors.filter(
      (doctor) =>
        (!specialisationId ||
          String(doctor.specialisationId) === specialisationId) &&
        (!normalized ||
          [
            doctor.fullName,
            doctor.specialisationName,
            doctor.qualifications,
            doctor.bio,
          ]
            .filter(Boolean)
            .some((value) => value.toLowerCase().includes(normalized)))
    );
  }, [doctors, keyword, specialisationId]);

  return (
    <div className="min-h-screen bg-page text-slate-800">
      <Header />

      <main>
        <section className="bg-gradient-to-br from-white via-soft to-[#DDF5F5]">
          <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16 lg:px-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-deep-teal">
              Lanka Care Hospital
            </p>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-navy sm:text-5xl">
              Find your doctor
            </h1>

            <p className="mt-4 max-w-2xl leading-7 text-slate-600">
              Explore our available medical specialists and find the right
              doctor for your healthcare needs.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <input
                  type="search"
                  aria-label="Search doctors"
                  className="w-full rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal focus:ring-2 focus:ring-teal/20"
                  placeholder="Search by doctor name, specialisation, or qualification"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setKeyword("");
                  setSpecialisationId("");
                }}
                className={`rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm font-semibold text-navy transition hover:border-teal hover:bg-soft ${FOCUS}`}
              >
                Clear filters
              </button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-navy">
                Available doctors
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Choose a doctor to view available sessions.
              </p>
            </div>

            {!loading && (
              <span className="rounded-full bg-teal/10 px-4 py-2 text-sm font-semibold text-deep-teal">
                {visibleDoctors.length} doctor
                {visibleDoctors.length === 1 ? "" : "s"} found
              </span>
            )}
          </div>

          {loading && (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <p className="text-sm font-medium text-slate-500">
                Loading doctors...
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              {error}
            </div>
          )}

          {!loading && !error && visibleDoctors.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
              <h3 className="text-lg font-bold text-navy">
                No doctors found
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Try another search term or clear your filters.
              </p>
            </div>
          )}

          {!loading && !error && visibleDoctors.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visibleDoctors.map((doctor) => (
                <article
                  key={doctor.id}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-teal/50 hover:shadow-xl hover:shadow-navy/5"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-soft text-deep-teal">
                    <span className="text-xl font-bold">
                      {doctor.fullName?.charAt(0)?.toUpperCase() || "D"}
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-navy">
                    {doctor.fullName}
                  </h3>

                  <p className="mt-2 text-sm font-semibold text-deep-teal">
                    {doctor.specialisationName || "Medical specialist"}
                  </p>

                  <div className="mt-4 space-y-2 text-sm text-slate-600">
                    {doctor.qualifications && (
                      <p>{doctor.qualifications}</p>
                    )}

                    {doctor.experienceYears != null && (
                      <p>{doctor.experienceYears} years of experience</p>
                    )}

                    {doctor.bio && (
                      <p className="line-clamp-3 leading-6">{doctor.bio}</p>
                    )}
                  </div>

                  <div className="mt-auto border-t border-slate-100 pt-5">
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      Consultation fee
                    </p>

                    <p className="mt-1 text-xl font-extrabold text-navy">
                      {doctor.consultationFee != null
                        ? `LKR ${Number(doctor.consultationFee).toLocaleString()}`
                        : "Contact hospital"}
                    </p>

                    <Link
                      href={`/patient/appointments/book_appointment?doctorId=${doctor.id}`}
                      className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-deep-teal px-4 py-3 text-sm font-bold text-white transition hover:bg-[#005A6B] ${FOCUS}`}
                    >
                      Choose a session
                      <span>→</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-7 text-sm text-slate-500 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
          <p>
            © {new Date().getFullYear()} Lanka Care Hospital. All rights
            reserved.
          </p>

          <Link
            href="/"
            className="font-semibold text-deep-teal hover:underline"
          >
            Back to home
          </Link>
        </div>
      </footer>
    </div>
  );
}
