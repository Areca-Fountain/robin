"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  GraduationCap,
  KeyRound,
  Link2,
  ScanSearch,
  Zap,
  type LucideIcon,
} from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import "./UniversityBanner.css";

/**
 * "For Universities" banner - sits on the home page between Platform and About us.
 *
 * Universities register on Robin as a company, create an API key, plug it into the
 * UIM (University Internship Management) Portal, and every service letter a student
 * submits after an internship is checked automatically instead of by hand.
 *
 * Change UIM_PORTAL_URL below if the portal ever moves.
 * All motion is CSS (see UniversityBanner.css). Entrance reuses the shared
 * .hiw-word / .hiw-sub / .hiw-pop helpers from app/globals.css via <Reveal>.
 */

const UIM_PORTAL_URL = "https://uim-system.netlify.app/";

const TITLE_LINES = ["Verify intern letters", "without the manual checks."];

interface Step {
  icon: LucideIcon;
  title: string;
  text: string;
}

const STEPS: Step[] = [
  { icon: KeyRound, title: "Get an API key", text: "Register your university on Robin as a company." },
  { icon: Link2, title: "Connect the portal", text: "Add the key to the UIM Portal once." },
  { icon: ScanSearch, title: "Verify in one click", text: "Check every student letter against Cardano." },
];

/** Deterministic floating dots (no Math.random, so server and client markup match). */
const DOTS = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  top: (i * 53 + 7) % 100,
  size: 2 + (i % 3),
  dur: 9 + (i % 5) * 2.5,
  delay: -((i * 1.7) % 12),
}));

function LetterMock() {
  return (
    <div className="uim-card relative w-full max-w-sm rounded-3xl border border-white/15 bg-white/[0.07] p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:p-6">
      <span aria-hidden className="uim-scan" />

      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-xl border border-sky-300/30 bg-sky-400/15 text-sky-200">
          <GraduationCap className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">Internship service letter</p>
          <p className="text-xs text-sky-200/70">Sample preview</p>
        </div>
      </div>

      <div className="mt-6 space-y-2.5" aria-hidden>
        <span className="uim-bar block h-2.5 w-full rounded-full" />
        <span className="uim-bar block h-2.5 w-[86%] rounded-full" style={{ "--d": "0.4s" } as CSSProperties} />
        <span className="uim-bar block h-2.5 w-[64%] rounded-full" style={{ "--d": "0.8s" } as CSSProperties} />
      </div>

      <div className="mt-6 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 font-mono text-[0.7rem] text-sky-100/70">
        <span className="text-sky-300/70">hash</span> 7f3a9c…e1b4d2
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
          </span>
          Authentic
        </span>
        <span className="text-xs text-sky-200/60">Locked on Cardano</span>
      </div>

      {/* floating chips */}
      <span className="uim-chip uim-chip-a absolute -right-3 -top-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0b1d4a]/90 px-3 py-1.5 text-xs font-medium text-sky-50 shadow-lg backdrop-blur-md sm:-right-8">
        <KeyRound className="size-3.5 text-sky-300" aria-hidden /> API key connected
      </span>
      <span className="uim-chip uim-chip-b absolute -bottom-4 -left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0b1d4a]/90 px-3 py-1.5 text-xs font-medium text-sky-50 shadow-lg backdrop-blur-md sm:-left-8">
        <Zap className="size-3.5 text-amber-300" aria-hidden /> No manual checks
      </span>
    </div>
  );
}

export default function UniversityBanner() {
  let w = 0;

  return (
    <section
      id="universities"
      className="relative z-20 -mt-[clamp(1.5rem,4vw,3.5rem)] scroll-mt-24 bg-slate-50 px-4 pb-[clamp(4rem,8vw,7rem)] sm:px-6"
    >
      <div className="uim-shell relative mx-auto max-w-6xl overflow-hidden rounded-[clamp(1.75rem,4vw,3rem)] border border-white/10 bg-[#040a18] shadow-[0_40px_90px_-40px_rgba(15,61,138,0.7)]">
        {/* animated background */}
        <div aria-hidden className="uim-bg pointer-events-none absolute inset-0">
          <span className="uim-aurora uim-aurora-a" />
          <span className="uim-aurora uim-aurora-b" />
          <span className="uim-aurora uim-aurora-c" />
          <span className="uim-grid" />
          <span className="uim-beam" />
          {DOTS.map((d, i) => (
            <span
              key={i}
              className="uim-dot"
              style={
                {
                  left: `${d.left}%`,
                  top: `${d.top}%`,
                  width: d.size,
                  height: d.size,
                  "--dur": `${d.dur}s`,
                  "--delay": `${d.delay}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>

        <div className="relative grid items-center gap-12 px-6 py-12 sm:px-10 sm:py-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-8 lg:px-16 lg:py-20">
          {/* copy */}
          <Reveal className="flex flex-col items-start text-left">
            <span className="hiw-sub inline-flex items-center gap-2 rounded-full border border-sky-300/25 bg-sky-400/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-sky-200">
              <GraduationCap className="size-3.5" aria-hidden />
              For Universities
            </span>

            <h2 className="mt-5 text-[clamp(2rem,4.6vw,3.6rem)] font-bold leading-[1.06] tracking-[-0.035em] text-white">
              <span className="sr-only">{TITLE_LINES.join(" ")}</span>
              <span aria-hidden>
                {TITLE_LINES.map((line, li) => (
                  <span key={li} className="block">
                    {line.split(" ").map((word, i, arr) => (
                      <span key={i} className="hiw-word" style={{ "--w": w++ } as CSSProperties}>
                        {word}
                        {i < arr.length - 1 ? "\u00A0" : ""}
                      </span>
                    ))}
                  </span>
                ))}
              </span>
            </h2>

            <p className="hiw-sub mt-5 max-w-xl text-base leading-relaxed text-sky-100/75 sm:text-[1.05rem]">
              Register your university on Robin, connect your API key to the{" "}
              <strong className="font-semibold text-white">University Internship Management Portal</strong>, and every
              service letter a student submits after an internship is checked automatically.
            </p>

            <ul className="hiw-sub mt-7 grid w-full max-w-xl list-none gap-3 sm:grid-cols-3">
              {STEPS.map((s, i) => {
                const Icon = s.icon;
                return (
                  <li
                    key={s.title}
                    className="uim-step rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-sm"
                    style={{ "--s": i } as CSSProperties}
                  >
                    <span className="uim-step-icon grid size-8 place-items-center rounded-lg border border-sky-300/25 bg-sky-400/10 text-sky-200">
                      <Icon className="size-4" strokeWidth={1.75} aria-hidden />
                    </span>
                    <p className="mt-3 text-sm font-semibold text-white">{s.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-sky-100/60">{s.text}</p>
                  </li>
                );
              })}
            </ul>

            <div className="hiw-sub mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <a
                href={UIM_PORTAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="glow-badge group inline-block rounded-full border border-white/15 bg-white/5 p-[4px] backdrop-blur-sm transition-transform duration-300 hover:scale-[1.03] active:scale-[0.99]"
              >
                <span className="flex items-center gap-2 rounded-full bg-gradient-to-b from-[#1f4fd1] to-[#0f2f86] px-6 py-3 text-base font-medium text-sky-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
                  Open UIM Portal
                  <ArrowUpRight
                    className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    strokeWidth={2.25}
                    aria-hidden
                  />
                </span>
              </a>

              <Link
                href="/register-company"
                className="uim-link inline-flex items-center gap-1.5 text-sm font-semibold text-sky-200 hover:text-white"
              >
                Register your university on Robin
                <BadgeCheck className="size-4" aria-hidden />
              </Link>
            </div>

            <p className="hiw-sub mt-5 text-xs text-sky-100/45">
              UIM Portal · Affiliated with Robin AI
            </p>
          </Reveal>

          {/* visual */}
          <Reveal delay={150} className="hiw-pop flex justify-center lg:justify-end">
            <LetterMock />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
