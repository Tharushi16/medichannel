
import Image from "next/image";
import Link from "next/link";
import {
  BriefcaseMedical,
  CalendarStats,
  ContactRound,
  ReportAnalytics,
} from "@deemlol/next-icons";

const focus =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky focus-visible:ring-offset-2";

const staffRoles = [
  { label: "Administrator", href: "/admin/login" },
  { label: "Hospital Manager", href: "/manager/login" },
  { label: "Doctor", href: "/doctor/login" },
  { label: "Cashier", href: "/cashier/login" },
  { label: "Pharmacy Staff", href: "/pharmacy/login" },
];

const services = [
  {
    icon: ContactRound,
    number: "01",
    title: "Find your specialist",
    description:
        "Explore doctors by medical speciality and find the right professional for your healthcare needs.",
    link: "/doctors",
    action: "Explore doctors",
  },
  {
    icon: CalendarStats,
    number: "02",
    title: "Book an appointment",
    description:
        "Choose a suitable consultation session and organise your hospital visit with ease.",
    link: "/patient/login",
    action: "Book a visit",
  },
  {
    icon: ReportAnalytics,
    number: "03",
    title: "Manage your care",
    description:
        "Access your appointments, follow queue progress and keep your visit information together.",
    link: "/patient/login",
    action: "Patient portal",
  },
];

const steps = [
  {
    number: "01",
    title: "Find a doctor",
    description:
        "Browse available doctors and choose a specialist for your needs.",
  },
  {
    number: "02",
    title: "Choose a session",
    description:
        "Select an available date and time for your physical or online visit.",
  },
  {
    number: "03",
    title: "Manage your visit",
    description:
        "Follow your appointment and stay informed through your patient portal.",
  },
];

function Logo() {
  return (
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
  );
}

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
              {!mobile && <span className="text-deep-teal">→</span>}
            </Link>
        ))}
      </>
  );
}

function Header() {
  return (
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-3 sm:px-8 lg:px-10">
          <Logo />

          <nav className="hidden items-center gap-8 lg:flex">
            <Link href="/" className="text-sm font-semibold text-navy">
              Home
            </Link>

            <Link
                href="/doctors"
                className="text-sm font-medium text-slate-600 transition hover:text-deep-teal"
            >
              Find a doctor
            </Link>

            <Link
                href="#services"
                className="text-sm font-medium text-slate-600 transition hover:text-deep-teal"
            >
              Our services
            </Link>

            <Link
                href="#how-it-works"
                className="text-sm font-medium text-slate-600 transition hover:text-deep-teal"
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

              <div className="absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-navy/10">
                <p className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Select your staff role
                </p>

                <StaffLoginLinks />
              </div>
            </details>

            <Link
                href="/patient/login"
                className="rounded-xl bg-deep-teal px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#005A6B]"
            >
              Patient Login
            </Link>
          </div>
        </div>

        {/* Mobile navigation */}
        <nav className="flex gap-2 overflow-x-auto border-t border-slate-100 px-5 py-2.5 lg:hidden">
          <Link
              href="/doctors"
              className="shrink-0 rounded-full bg-soft px-4 py-2 text-xs font-semibold text-navy"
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

function Hero() {
  return (
      <section className="relative overflow-hidden bg-gradient-to-br from-white via-soft to-[#DDF5F5]">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-teal/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 left-0 h-96 w-96 rounded-full bg-sky/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:px-10 lg:py-24">
          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-teal/20 bg-white/80 px-4 py-2 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-teal" />
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-deep-teal">
              Lanka Care Hospital
            </span>
            </div>

            <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.12] tracking-tight text-navy sm:text-5xl lg:text-6xl">
              Better healthcare starts with
              <span className="text-deep-teal"> better connections.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
              Discover trusted medical specialists, book appointments and
              manage your healthcare journey through one convenient digital
              platform.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                  href="/doctors"
                  className={`inline-flex items-center justify-center gap-3 rounded-xl bg-deep-teal px-7 py-4 text-sm font-bold text-white shadow-lg shadow-deep-teal/20 transition hover:-translate-y-0.5 hover:bg-[#005A6B] ${focus}`}
              >
                Find a doctor
                <span aria-hidden="true">→</span>
              </Link>

              <Link
                  href="/patient/register"
                  className={`inline-flex items-center justify-center rounded-xl border border-navy/15 bg-white px-7 py-4 text-sm font-bold text-navy shadow-sm transition hover:border-teal hover:bg-soft ${focus}`}
              >
                Create an account
              </Link>
            </div>

            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-600">
              {["Secure patient access", "Online and physical visits"].map(
                  (item) => (
                      <span key={item} className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal/10 text-xs font-bold text-deep-teal">
                    ✓
                  </span>
                        {item}
                </span>
                  )
              )}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-4 rounded-[2.5rem] bg-teal/10 blur-2xl" />

            <div className="relative overflow-hidden rounded-[2rem] border-4 border-white shadow-2xl shadow-navy/15">
              <div className="relative aspect-[4/3]">
                <Image
                    src="/Images/doctor-consultation.png"
                    alt="Doctor consulting with a patient"
                    fill
                    priority
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-cover"
                />
              </div>
            </div>

            <div className="absolute -bottom-6 left-4 right-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-xl sm:left-auto sm:right-[-1rem] sm:w-72">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-soft text-deep-teal">
                  <CalendarStats size={25} />
                </div>
                <div>
                  <p className="font-bold text-navy">Your care, organised</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Appointments and visits in one place
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
  );
}

function Services() {
  return (
      <section id="services" className="scroll-mt-24 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-deep-teal">
              Our services
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              Healthcare made simpler
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Everything you need to organise your hospital visits in one
              convenient place.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {services.map((service) => {
              const Icon = service.icon;

              return (
                  <Link
                      key={service.number}
                      href={service.link}
                      className={`group rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-teal/50 hover:shadow-xl hover:shadow-navy/5 ${focus}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-soft text-deep-teal transition group-hover:bg-teal group-hover:text-white">
                        <Icon size={27} strokeWidth={1.7} />
                      </div>
                      <span className="text-sm font-bold tracking-widest text-slate-300">
                    {service.number}
                  </span>
                    </div>

                    <h3 className="mt-7 text-xl font-bold text-navy">
                      {service.title}
                    </h3>
                    <p className="mt-3 min-h-20 text-sm leading-7 text-slate-600">
                      {service.description}
                    </p>

                    <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-deep-teal">
                  {service.action}
                      <span className="transition group-hover:translate-x-1">→</span>
                </span>
                  </Link>
              );
            })}
          </div>
        </div>
      </section>
  );
}

function HowItWorks() {
  return (
      <section
          id="how-it-works"
          className="scroll-mt-24 bg-page py-20 sm:py-24"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:px-10">
          <div className="relative overflow-hidden rounded-[2rem] shadow-xl">
            <div className="relative aspect-[5/4]">
              <Image
                  src="/Images/clinic-reception.jpg"
                  alt="Hospital reception area"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
              />
            </div>
            <div className="absolute bottom-5 left-5 right-5 rounded-xl bg-white/95 p-4 shadow-lg backdrop-blur">
              <div className="flex items-center gap-3">
                <BriefcaseMedical size={25} className="text-deep-teal" />
                <div>
                  <p className="text-sm font-bold text-navy">
                    Connected hospital services
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    A more organised healthcare experience
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-deep-teal">
              Simple process
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              Your next visit, in three simple steps
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Use MediChannel to move from finding a specialist to managing your
              hospital appointment.
            </p>

            <div className="mt-9 space-y-7">
              {steps.map((step) => (
                  <div key={step.number} className="flex gap-5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy text-sm font-extrabold text-white">
                      {step.number}
                    </div>
                    <div>
                      <h3 className="font-bold text-navy">{step.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {step.description}
                      </p>
                    </div>
                  </div>
              ))}
            </div>

            <Link
                href="/doctors"
                className={`mt-9 inline-flex items-center gap-2 font-bold text-deep-teal transition hover:gap-3 ${focus}`}
            >
              Get started <span>→</span>
            </Link>
          </div>
        </div>
      </section>
  );
}

function CallToAction() {
  return (
      <section className="bg-white px-5 py-16 sm:px-8 sm:py-20">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-navy px-7 py-12 sm:px-12 lg:px-16 lg:py-14">
          <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-teal/20 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal">
                Start with MediChannel
              </p>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight text-white sm:text-4xl">
                Take the next step in your healthcare journey.
              </h2>
              <p className="mt-4 leading-7 text-white/75">
                Find a doctor and organise your next hospital visit with
                MediChannel.
              </p>
            </div>

            <Link
                href="/doctors"
                className={`inline-flex shrink-0 items-center justify-center gap-3 rounded-xl bg-white px-7 py-4 text-sm font-bold text-navy transition hover:bg-soft ${focus}`}
            >
              Browse doctors <span>→</span>
            </Link>
          </div>
        </div>
      </section>
  );
}

function Footer() {
  return (
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
          <div>
            <Logo />
            <p className="mt-3 text-sm text-slate-500">
              Connected care for every visit.
            </p>
            <p className="mt-2 text-xs text-slate-400">
              © {new Date().getFullYear()} Lanka Care Hospital. All rights
              reserved.
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap gap-6">
            <Link
                href="/doctors"
                className="text-sm font-medium text-slate-600 hover:text-deep-teal"
            >
              Find a doctor
            </Link>
            <Link
                href="/patient/login"
                className="text-sm font-medium text-slate-600 hover:text-deep-teal"
            >
              Patient login
            </Link>
            <Link
                href="/admin/login"
                className="text-sm font-medium text-slate-600 hover:text-deep-teal"
            >
              Staff login
            </Link>
          </nav>
        </div>
      </footer>
  );
}

export default function HomePage() {
  return (
      <div className="min-h-screen bg-white text-slate-800 antialiased">
        <Header />
        <main>
          <Hero />
          <Services />
          <HowItWorks />
          <CallToAction />
        </main>
        <Footer />
      </div>
  );
}
