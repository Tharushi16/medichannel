"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BriefcaseMedical,
  CalendarStats,
  ContactRound,
  ReportAnalytics,
  Speakerphone,
} from "@deemlol/next-icons";

const services = [
  { icon: ContactRound, title: "Find the right doctor", text: "Explore active doctors by speciality, experience and consultation type.", href: "/doctors", action: "Browse doctors" },
  { icon: CalendarStats, title: "Book with confidence", text: "Choose an available session, receive your queue number and keep your visit organised.", href: "/patient/login", action: "Book an appointment" },
  { icon: ReportAnalytics, title: "Stay informed", text: "Follow appointment progress, consultation notes and visit history from one portal.", href: "/patient/login", action: "Open patient portal" },
];

const steps = [
  ["01", "Choose a doctor", "Search by speciality and compare the doctors currently accepting sessions."],
  ["02", "Select a session", "Pick a physical or online appointment time that works for you."],
  ["03", "Follow your care", "Use your patient portal to track the queue and keep your records together."],
];

function MediChannelLogo() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f6faff] text-slate-900">
      <div className="relative isolate">
        <div className="pointer-events-none absolute -right-40 -top-40 -z-10 h-[34rem] w-[34rem] rounded-full bg-cyan-100/70 blur-3xl" />
        <div className="pointer-events-none absolute -left-48 top-[34rem] -z-10 h-[28rem] w-[28rem] rounded-full bg-blue-100/60 blur-3xl" />

        <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
          <Link href="/" className="flex items-center gap-3" aria-label="MediChannel home">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#135f86] text-xl font-bold text-white shadow-lg shadow-cyan-900/15">M</span>
            <span><span className="block text-lg font-bold tracking-tight text-[#123b5d]">MediChannel</span><span className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-cyan-700">Lanka Care Hospital</span></span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 lg:flex" aria-label="Main navigation">
            <Link className="transition hover:text-[#135f86]" href="/doctors">Find a doctor</Link>
            <a className="transition hover:text-[#135f86]" href="#how-it-works">How it works</a>
            <a className="transition hover:text-[#135f86]" href="#services">Patient services</a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/login" className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white hover:text-[#135f86] sm:inline-flex">Staff login</Link>
            <Link href="/patient/login" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-[#135f86] shadow-sm transition hover:border-cyan-300 hover:bg-cyan-50">Patient login</Link>
          </div>
        </header>

        <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:pb-28 lg:pt-20">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-white/80 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-cyan-800 shadow-sm"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Care that moves with you</div>
            <h1 className="max-w-3xl text-5xl font-bold leading-[1.05] tracking-[-0.04em] text-[#103655] sm:text-6xl lg:text-7xl">Your care journey, <span className="text-[#1596a8]">all in one place.</span></h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600 sm:text-xl">Find the right doctor, book a convenient appointment and follow your visit from booking to consultation through the secure MediChannel patient portal.</p>
            <div className="mt-9 flex flex-wrap gap-3"><Link href="/doctors" className="inline-flex items-center justify-center rounded-xl bg-[#135f86] px-5 py-3.5 text-sm font-bold text-white shadow-xl shadow-cyan-900/20 transition hover:-translate-y-0.5 hover:bg-[#0e4b6a]">Find a doctor <span className="ml-2 text-lg">→</span></Link><Link href="/patient/register" className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-[#135f86] shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 hover:bg-cyan-50">Create patient account</Link></div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-500"><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-500" />Secure patient access</span><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-500" />Physical and online visits</span><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-500" />Live queue updates</span></div>
          </div>

          <div className="relative mx-auto w-full max-w-xl"><div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-br from-cyan-200/60 via-white/20 to-blue-200/60 blur-2xl" /><div className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-[#103b5b] p-4 shadow-2xl shadow-slate-900/15 sm:p-6"><div className="rounded-[1.4rem] bg-white p-5 sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-700">Patient portal</p><h2 className="mt-2 text-2xl font-bold tracking-tight text-[#123b5d]">A clearer way to manage care</h2></div><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700"><CalendarStats size={24} strokeWidth={1.7} /></div></div><div className="mt-7 grid gap-3 sm:grid-cols-2"><PortalCard icon={ContactRound} title="Your doctor" text="Find a specialist who fits your needs." /><PortalCard icon={CalendarStats} title="Your appointment" text="Book and manage your next visit." /><PortalCard icon={ReportAnalytics} title="Your progress" text="Keep track of visits and care history." /><PortalCard icon={Speakerphone} title="Your updates" text="Stay informed about hospital notices." /></div><div className="mt-5 rounded-2xl bg-gradient-to-r from-[#e7f8f7] to-[#eef6ff] p-4"><p className="text-sm font-bold text-[#135f86]">Designed around your time</p><p className="mt-1 text-sm leading-6 text-slate-600">One secure place for appointments, queue progress and online consultations.</p></div></div><div className="flex items-center justify-between px-2 pt-4 text-xs font-semibold text-cyan-100/80"><span>Connected care, made simple</span><span>MEDICHANNEL</span></div></div></div>
        </section>
      </div>

      <section id="services" className="border-y border-slate-200/80 bg-white/75 py-20"><div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10"><div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-700">Everything in one portal</p><h2 className="mt-3 text-3xl font-bold tracking-tight text-[#103655] sm:text-4xl">Healthcare that feels organised.</h2><p className="mt-4 leading-7 text-slate-600">MediChannel connects patients, doctors and hospital teams around the moments that matter.</p></div><div className="mt-10 grid gap-5 md:grid-cols-3">{services.map((service) => <ServiceCard key={service.title} {...service} />)}</div></div></section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10 lg:py-24"><div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-700">How it works</p><h2 className="mt-3 text-3xl font-bold tracking-tight text-[#103655] sm:text-4xl">From search to care, without the friction.</h2><p className="mt-4 leading-7 text-slate-600">A simple digital path for your next hospital visit—whether you are at home or already on site.</p></div><div className="grid gap-4 sm:grid-cols-3">{steps.map(([number, title, text]) => <div key={number} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="text-sm font-bold text-cyan-700">{number}</span><h3 className="mt-8 font-bold text-[#123b5d]">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{text}</p></div>)}</div></div></section>

      <section className="mx-5 mb-16 overflow-hidden rounded-[2rem] bg-[#103b5b] sm:mx-8 lg:mx-auto lg:max-w-7xl lg:mb-24"><div className="grid gap-8 px-6 py-10 sm:px-10 lg:grid-cols-[1fr_auto] lg:items-center lg:px-14 lg:py-12"><div><div className="flex items-center gap-3 text-cyan-200"><BriefcaseMedical size={22} strokeWidth={1.7} /><span className="text-xs font-bold uppercase tracking-[0.18em]">Care with confidence</span></div><h2 className="mt-4 max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">Your health information deserves a thoughtful home.</h2><p className="mt-4 max-w-2xl leading-7 text-blue-100/80">Private medical information is protected by the MediChannel application and shown only within the appropriate patient or treating-doctor experience.</p></div><Link href="/patient/register" className="inline-flex items-center justify-center rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-[#135f86] transition hover:bg-cyan-50">Start your journey <span className="ml-2 text-lg">→</span></Link></div></section>

      <footer className="border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-sm text-slate-500 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10"><div><p className="font-bold text-[#123b5d]">MediChannel</p><p className="mt-1">Lanka Care Hospital · Connected care for every visit.</p></div><div className="flex flex-wrap gap-5"><Link className="hover:text-[#135f86]" href="/doctors">Find a doctor</Link><Link className="hover:text-[#135f86]" href="/patient/login">Patient login</Link><Link className="hover:text-[#135f86]" href="/login">Staff login</Link></div></div></footer>
    </main>
  );
}

function PortalCard({ icon: Icon, title, text }) {
  return <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-cyan-700 shadow-sm"><Icon size={20} strokeWidth={1.7} /></span><p className="mt-3 text-sm font-bold text-[#123b5d]">{title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{text}</p></div>;
}

function ServiceCard({ icon: Icon, title, text, href, action }) {
  return <Link href={href} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-cyan-300 hover:shadow-lg"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700 transition group-hover:bg-cyan-100"><Icon size={25} strokeWidth={1.7} /></span><h3 className="mt-6 text-lg font-bold text-[#123b5d]">{title}</h3><p className="mt-2 min-h-14 text-sm leading-6 text-slate-600">{text}</p><span className="mt-5 inline-flex text-sm font-bold text-cyan-700">{action}<span className="ml-2 transition group-hover:translate-x-1">→</span></span></Link>;
}
