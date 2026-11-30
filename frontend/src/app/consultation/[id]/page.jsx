"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

export default function ConsultationPage() {
  const { id } = useParams();

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">Online consultation</h1>
      <p className="mt-3 text-slate-600">
        Consultation {id} will be available only after the doctor starts the
        appointment. Private chat delivery is tracked as a backend follow-up.
      </p>
      <Link className="mt-6 inline-block text-teal-700 underline" href="/patient/dashboard">
        Return to dashboard
      </Link>
    </main>
  );
}
