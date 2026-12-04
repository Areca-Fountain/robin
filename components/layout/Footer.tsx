"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, MapPin, Phone } from "lucide-react";
import "./Footer.css";

/**
 * Site footer (dark, grid background, blue glow at the top).
 *
 * - Edit CONTACT / COLUMNS below to change details and links.
 * - It is hidden on the pages listed in HIDE_ON (dashboards and the /about page).
 */

const CONTACT = {
  email: "arecafountain.co@gmail.com",
  phone: "+94761117925",
  phoneLabel: "+94 76 111 7925",
  location: "Uva Wellassa University, Badulla, Sri Lanka",
};

const GITHUB_URL = "https://github.com/Areca-Fountain";

const COLUMNS = [
  {
    title: "Solutions",
    links: [
      { label: "For Companies", href: "/register-company" },
      { label: "For Registrars", href: "/registrar" },
      { label: "For Verifiers", href: "/verify" },
      { label: "For Job Seekers", href: "/verify-private" },
    ],
  },
  {
    title: "Platform",
    links: [
      { label: "Overview", href: "/" },
      { label: "Verify Service Letter", href: "/verify" },
      { label: "Private Verify", href: "/verify-private" },
      { label: "Developers & API", href: "/developers" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Company Login", href: "/login" },
      { label: "Register a Company", href: "/register-company" },
      { label: "Contact", href: `mailto:${CONTACT.email}` },
    ],
  },
];

const HIDE_ON = ["/dashboard", "/admin", "/manage-applications", "/about"];

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.4-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

const linkCls = "footer-link text-sm text-slate-200/90 hover:text-sky-400";

export default function Footer() {
  const pathname = usePathname();
  if (HIDE_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

  return (
    <footer className="relative isolate overflow-hidden bg-[#050b1a] text-white">
      {/* animated grid: slow drift + a bright light that sweeps across the lines */}
      <div aria-hidden className="footer-grid pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden className="footer-grid-glow pointer-events-none absolute inset-0 -z-10" />

      {/* blue glow at the top */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72"
        style={{
          background:
            "radial-gradient(ellipse 55% 100% at 50% 0%, rgba(0,136,235,0.28), rgba(15,61,138,0.12) 55%, transparent 100%)",
        }}
      />

      <div className="mx-auto max-w-7xl px-6 pb-8 pt-16 sm:px-8 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.25fr_2fr] lg:gap-16">
          {/* brand + contact */}
          <div>
            <Link
              href="/"
              aria-label="Robin home"
              className="inline-block rounded-xl bg-white px-3 py-1.5 shadow-[0_8px_24px_-12px_rgba(0,136,235,0.7)]"
            >
              <Image src="/robin-logo.png" alt="Robin" width={896} height={343} className="h-9 w-auto" />
            </Link>

            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-sky-200/70">
              Verified work history, issued once and trusted everywhere. Companies issue, job seekers hold,
              verifiers confirm, tamper-proof on Cardano and Midnight.
            </p>

            <div className="mt-6 flex gap-2.5">
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Robin on GitHub"
                className="grid size-9 place-items-center rounded-lg border border-white/15 text-slate-300 transition duration-200 hover:-translate-y-0.5 hover:border-sky-400/60 hover:text-sky-400"
              >
                <GithubIcon className="size-4" />
              </a>
              <a
                href={`mailto:${CONTACT.email}`}
                aria-label="Email Robin"
                className="grid size-9 place-items-center rounded-lg border border-white/15 text-slate-300 transition duration-200 hover:-translate-y-0.5 hover:border-sky-400/60 hover:text-sky-400"
              >
                <Mail className="size-4" />
              </a>
            </div>

            <ul className="mt-8 space-y-3.5 text-sm text-slate-200/90">
              <li>
                <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-3 transition-colors hover:text-sky-400">
                  <Mail className="size-4 shrink-0 text-sky-400" />
                  {CONTACT.email}
                </a>
              </li>
              <li>
                <a href={`tel:${CONTACT.phone}`} className="flex items-center gap-3 transition-colors hover:text-sky-400">
                  <Phone className="size-4 shrink-0 text-sky-400" />
                  {CONTACT.phoneLabel}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-sky-400" />
                {CONTACT.location}
              </li>
            </ul>
          </div>

          {/* link columns */}
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h3 className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">{col.title}</h3>
                <ul className="mt-5 space-y-3.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      {l.href.startsWith("mailto:") ? (
                        <a href={l.href} className={linkCls}>
                          {l.label}
                        </a>
                      ) : (
                        <Link href={l.href} className={linkCls}>
                          {l.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; Robin by Areca Fountain. All rights reserved.</p>
          <p className="flex items-center gap-2">
            Built on
            <Image src="/logos/cardano.svg" alt="Cardano" width={18} height={18} unoptimized className="size-4" />
            Cardano
            <span aria-hidden className="text-white/25">
              &middot;
            </span>
            <Image src="/logos/midnight.svg" alt="Midnight" width={18} height={18} unoptimized className="size-4" />
            Midnight
          </p>
        </div>
      </div>
    </footer>
  );
}
