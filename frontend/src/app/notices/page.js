"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, userApiError } from "../../lib/api";

/** Loads published hospital notices from the public backend endpoint for guests and patients. */
export default function NoticesPage() {
  const [notices, setNotices] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/notices").then(setNotices).catch((requestError) => setError(userApiError(requestError, "Unable to load hospital notices.")));
  }, []);

  return <main className="mx-auto min-h-screen max-w-4xl bg-slate-50 p-6 text-slate-900"><div className="mb-6 flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">MediChannel</p><h1 className="mt-2 text-3xl font-semibold">Hospital notices</h1></div><Link href="/patient/dashboard" className="text-sm font-semibold text-teal-700">Patient portal</Link></div>{error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{notices.length === 0 && !error ? <p className="rounded-2xl bg-white p-5 text-slate-600 shadow-sm">There are no active notices.</p> : <div className="space-y-4">{notices.map((notice) => <article key={notice.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">{notice.title}</h2><p className="mt-2 whitespace-pre-wrap text-slate-600">{notice.content}</p>{notice.publishedAt && <time className="mt-3 block text-xs text-slate-400">Published {new Date(notice.publishedAt).toLocaleDateString("en-LK")}</time>}</article>)}</div>}</main>;
}
