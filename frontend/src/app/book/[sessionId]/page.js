"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

export default function BookSessionPage() {
  const { sessionId } = useParams();

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">Book a session</h1>
      <p className="mt-3 text-slate-600">
        Session {sessionId} is ready for booking through the authenticated
        appointment API.
      </p>
      <Link className="mt-6 inline-block text-teal-700 underline" href="/doctors">
        Return to doctor search
      </Link>
    </main>
  );
}
