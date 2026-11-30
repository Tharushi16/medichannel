import Link from "next/link";

/** Explains a role mismatch without revealing the protected page contents. */
export default function ForbiddenPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-slate-900">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-600">403 · Access denied</p>
        <h1 className="mt-3 text-3xl font-semibold">You cannot access this area</h1>
        <p className="mt-3 text-slate-600">Your account does not have the role required for this page.</p>
        <Link href="/login" className="mt-6 inline-block rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white">
          Return to login
        </Link>
      </section>
    </main>
  );
}
