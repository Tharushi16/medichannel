import Image from "next/image";
import Link from "next/link";
import {
  BriefcaseMedical,
  CalendarStats,
  ContactRound,
  ReportAnalytics,
} from "@deemlol/next-icons";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2";

const HOSPITAL_NAME = process.env.NEXT_PUBLIC_HOSPITAL_NAME || "Hospital";

const NAV = [
  { label: "Find a doctor", href: "/doctors" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Patient services", href: "#services" },
];

const SERVICES = [
  {
    icon: ContactRound,
    title: "Find the right doctor",
    text: "Explore active doctors by specialty, experience and consultation type.",
    href: "/doctors",
    action: "Browse doctors",
  },
  {
    icon: CalendarStats,
    title: "Book with confidence",
    text: "Choose an available session, receive your queue number and keep your visit organised.",
    href: "/patient/login",
    action: "Book an appointment",
  },
  {
    icon: ReportAnalytics,
    title: "Stay informed",
    text: "Follow appointment progress, consultation notes and visit history from one portal.",
    href: "/patient/login",
    action: "Open patient portal",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Choose a doctor",
    text: "Search by specialty and compare the doctors currently accepting sessions.",
  },
  {
    number: "02",
    title: "Select a session",
    text: "Pick a physical or online appointment time that works for you.",
  },
  {
    number: "03",
    title: "Follow your care",
    text: "Use your patient portal to track the queue and keep your records together.",
  },
];

const TRUST_POINTS = [
  "Secure patient access",
  "Physical and online visits",
  "Live queue updates",
];

export default function HomePage() {
  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-brand-50 text-slate-800 antialiased">
      <a
        href="#main"
        className={`sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-700 focus:shadow-lg ${FOCUS}`}
      >
        Skip to content
      </a>

      <Header />

      <main id="main" className="overflow-hidden">
        <Hero />
        <Services />
        <HowItWorks />
        <Reassurance />
      </main>

      <Footer year={year} />
    </div>
  );
}

/* ---------- Header ---------- */

function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-brand-100 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-8 lg:px-10">
        <Logo />

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-8 text-sm font-medium text-slate-600 lg:flex"
        >
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-md transition hover:text-brand-700 ${FOCUS}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/login"
            className={`hidden rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-brand-50 hover:text-brand-700 sm:inline-flex ${FOCUS}`}
          >
            Staff login
          </Link>

          <Link
            href="/patient/login"
            className={`rounded-xl border border-brand-200 bg-white px-3.5 py-2 text-sm font-semibold text-brand-700 shadow-sm transition hover:border-brand-400 hover:bg-brand-50 ${FOCUS}`}
          >
            Patient login
          </Link>
        </div>
      </div>

      <nav
        aria-label="Quick links"
        className="flex gap-2 overflow-x-auto px-5 pb-3 text-sm font-medium text-slate-600 lg:hidden [&::-webkit-scrollbar]:hidden"
      >
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`shrink-0 rounded-full border border-brand-100 bg-white px-3.5 py-1.5 transition hover:border-brand-400 hover:text-brand-700 ${FOCUS}`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

/* ---------- Hero ---------- */

function Hero() {
  return (
    <section className="relative isolate bg-gradient-to-b from-white to-brand-50">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-32 pt-12 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-12 lg:px-10 lg:pb-40 lg:pt-20">
        <div>
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-brand-700 shadow-sm">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-accent-500"
            />
            Care that moves with you
          </p>

          <h1 className="max-w-3xl text-5xl font-bold leading-[1.05] tracking-[-0.04em] text-brand-900 sm:text-6xl lg:text-7xl">
            Your care journey,{" "}
            <span className="text-brand-600">all in one place.</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600 sm:text-xl">
            Find the right doctor, book a convenient appointment and follow your
            visit from booking to consultation through the secure MediChannel
            patient portal.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <PrimaryLink href="/doctors">
              Find a doctor
              <span aria-hidden="true" className="ml-2 text-lg">
                →
              </span>
            </PrimaryLink>

            <SecondaryLink href="/patient/register">
              Create patient account
            </SecondaryLink>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-500">
            {TRUST_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-accent-500"
                />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <HeroImage />
      </div>
    </section>
  );
}

/* ---------- Services ---------- */

function Services() {
  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="scroll-mt-24 bg-white py-20"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <SectionHeading
          id="services-heading"
          eyebrow="Everything in one portal"
          title="Healthcare that feels organised."
          description="MediChannel connects patients, doctors and hospital teams around the moments that matter."
        />

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {SERVICES.map((service) => (
            <ServiceCard key={service.title} {...service} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- How it works ---------- */

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 sm:px-8 lg:px-10 lg:py-24"
    >
      <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-xl shadow-brand-900/10">
          <Image
            src="/images/clinic-reception.jpg"
            alt="Patients being welcomed at a bright hospital reception desk"
            fill
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="object-cover"
          />
        </div>

        <div>
          <SectionHeading
            id="how-heading"
            eyebrow="How it works"
            title="From search to care, without the friction."
            description="A simple digital path for your next hospital visit, whether you are at home or already on site."
          />

          <ol className="mt-8 grid gap-4 sm:grid-cols-3">
            {STEPS.map((step) => (
              <li
                key={step.number}
                className="rounded-2xl border border-brand-100 bg-white p-5 shadow-sm"
              >
                <span className="text-sm font-bold text-accent-600">
                  {step.number}
                </span>

                <h3 className="mt-6 font-bold text-brand-900">
                  {step.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ---------- Reassurance ---------- */

function Reassurance() {
  return (
    <section
      aria-labelledby="privacy-heading"
      className="mx-5 mb-16 overflow-hidden rounded-[2rem] bg-brand-900 sm:mx-8 lg:mx-auto lg:mb-24 lg:max-w-7xl"
    >
      <div className="relative">
        <Image
          src="/images/care-team.png"
          alt=""
          fill
          sizes="100vw"
          className="object-cover opacity-25"
        />

        <div className="relative grid gap-8 px-6 py-10 sm:px-10 lg:grid-cols-[1fr_auto] lg:items-center lg:px-14 lg:py-14">
          <div>
            <div className="flex items-center gap-3 text-accent-500">
              <span aria-hidden="true">
                <BriefcaseMedical size={22} strokeWidth={1.7} />
              </span>

              <span className="text-xs font-bold uppercase tracking-[0.18em] text-brand-100">
                Care with confidence
              </span>
            </div>

            <h2
              id="privacy-heading"
              className="mt-4 max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl"
            >
              Your health information deserves a thoughtful home.
            </h2>

            <p className="mt-4 max-w-2xl leading-7 text-brand-100/90">
              Your medical information is protected within MediChannel and is
              shown only in the patient and treating-doctor views it is meant
              for.
            </p>
          </div>

          <Link
            href="/patient/register"
            className={`inline-flex items-center justify-center rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-brand-700 transition hover:bg-brand-50 ${FOCUS} focus-visible:ring-offset-brand-900`}
          >
            Start your journey
            <span aria-hidden="true" className="ml-2 text-lg">
              →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ---------- Footer ---------- */

function Footer({ year }) {
  return (
    <footer className="border-t border-brand-100 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-sm text-slate-500 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
        <div>
          <p className="font-bold text-brand-900">MediChannel</p>

          <p className="mt-1">
            {HOSPITAL_NAME} · Connected care for every visit.
          </p>

          <p className="mt-2 text-xs text-slate-400">
            © {year} {HOSPITAL_NAME}. All rights reserved.
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap gap-5">
          <Link className="hover:text-brand-700" href="/doctors">
            Find a doctor
          </Link>

          <Link className="hover:text-brand-700" href="/patient/login">
            Patient login
          </Link>

          <Link className="hover:text-brand-700" href="/admin/login">
            Staff login
          </Link>
        </nav>
      </div>
    </footer>
  );
}

/* ---------- Building blocks ---------- */

function Logo() {
  return (
    <Link
      href="/"
      aria-label="MediChannel home"
      className={`flex items-center rounded-xl ${FOCUS}`}
    >
      <Image
        src="/images/medichannel-logo.png"
        alt={`MediChannel - ${HOSPITAL_NAME}`}
        width={280}
        height={90}
        priority
        className="h-10 w-auto object-contain sm:h-12"
      />
    </Link>
  );
}

function HeroImage() {
  return (
    <div className="relative mx-auto w-full max-w-none">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] sm:aspect-[5/4]">
        <Image
          src="/images/doctor-consultation.png"
          alt="A doctor in a white coat speaking with a patient during a consultation"
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
      </div>

      <div className="absolute -bottom-10 left-4 right-4 rounded-2xl border border-brand-100 bg-white p-4 shadow-xl shadow-brand-900/10 sm:left-auto sm:right-6 sm:w-80">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <CalendarStats size={22} strokeWidth={1.7} />
          </span>

          <div>
            <p className="text-sm font-bold text-brand-900">
              Your appointment
            </p>

            <p className="text-xs leading-5 text-slate-500">
              Book and manage your next visit in the patient portal.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({ id, eyebrow, title, description }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">
        {eyebrow}
      </p>

      <h2
        id={id}
        className="mt-3 text-3xl font-bold tracking-tight text-brand-900 sm:text-4xl"
      >
        {title}
      </h2>

      {description && (
        <p className="mt-4 leading-7 text-slate-600">{description}</p>
      )}
    </div>
  );
}

function PrimaryLink({ href, children }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center rounded-xl bg-brand-600 px-5 py-3.5 text-sm font-bold text-white shadow-xl shadow-brand-900/20 transition hover:-translate-y-0.5 hover:bg-brand-700 ${FOCUS}`}
    >
      {children}
    </Link>
  );
}

function SecondaryLink({ href, children }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center rounded-xl border border-brand-200 bg-white px-5 py-3.5 text-sm font-bold text-brand-700 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-400 hover:bg-brand-50 ${FOCUS}`}
    >
      {children}
    </Link>
  );
}

function ServiceCard({ icon: Icon, title, text, href, action }) {
  return (
    <Link
      href={href}
      className={`group rounded-2xl border border-brand-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-brand-400 hover:shadow-lg ${FOCUS}`}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-100">
        <Icon size={25} strokeWidth={1.7} />
      </span>

      <h3 className="mt-6 text-lg font-bold text-brand-900">{title}</h3>

      <p className="mt-2 min-h-[3.5rem] text-sm leading-6 text-slate-600">
        {text}
      </p>

      <span className="mt-5 inline-flex text-sm font-bold text-brand-600">
        {action}

        <span
          aria-hidden="true"
          className="ml-2 transition group-hover:translate-x-1"
        >
          →
        </span>
      </span>
    </Link>
  );
}
