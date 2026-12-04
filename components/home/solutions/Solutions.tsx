"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, Building2, SearchCheck, UserRound, type LucideIcon } from "lucide-react";
import Reveal from "@/components/motion/Reveal";

/**
 * "Built for everyone in the verification chain." - fourth panel of the home
 * page, directly under How it works. Three gradient audience cards that keep
 * moving on their own (drifting gradient, scrolling grid, floating glow orbs,
 * light sweep, bobbing icon + nudging arrow). All motion is CSS, see the
 * `sol-*` block in app/globals.css.
 */

interface Audience {
  tone: "blue" | "navy" | "green";
  icon: LucideIcon;
  title: string;
  text: string;
  href: string;
}

const AUDIENCES: Audience[] = [
  {
    tone: "blue",
    icon: Building2,
    title: "For Employers",
    text: "Stop answering verification emails. Issue credentials once, at zero cost, and get insight into where your alumni go next.",
    href: "/register-company",
  },
  {
    tone: "navy",
    icon: SearchCheck,
    title: "For Verifiers",
    text: "Close employment checks with employer-sourced data, a signed report and a complete audit trail.",
    href: "/verify",
  },
  {
    tone: "green",
    icon: UserRound,
    title: "For Professionals",
    text: "Carry a verified record of every role you have held. Share it on your terms and know every time it is checked.",
    href: "/verify-private",
  },
];

const TITLE_LINES = ["Built for everyone in", "the verification chain."];

export default function Solutions() {
  let w = 0;
  return (
    <section
      id="solutions"
      className="relative isolate z-20 -mt-[clamp(2rem,5vw,4rem)] scroll-mt-24 overflow-hidden bg-white pb-[clamp(6rem,10vw,9rem)] pt-[clamp(4rem,8vw,7rem)] shadow-[0_-20px_60px_rgba(0,0,0,0.35)]"
    >
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        {/* header */}
        <Reveal className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="sol-eyebrow text-xs font-semibold uppercase tracking-[0.22em] text-blue-600">Solutions</div>
          <h2 className="mt-4 text-[clamp(2.1rem,5.2vw,3.75rem)] font-bold leading-[1.06] tracking-[-0.04em] text-slate-900">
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
          <p className="hiw-sub mt-5 max-w-2xl text-[clamp(1rem,1.5vw,1.15rem)] leading-relaxed text-slate-600">
            Whether you issue records, confirm them or own them, Robin removes the waiting, the repetition and the
            doubt.
          </p>
        </Reveal>

        {/* cards */}
        <ul className="mt-[clamp(2.5rem,5vw,4.5rem)] grid list-none grid-cols-1 gap-5 md:grid-cols-3">
          {AUDIENCES.map((a, i) => {
            const Icon = a.icon;
            return (
              <li key={a.title} className="sol-bob h-full" style={{ "--s": i } as CSSProperties}>
                <Reveal delay={i * 140} className="hiw-pop h-full">
                  <Link
                    href={a.href}
                    className={`sol-card sol-${a.tone} group flex h-full min-h-[18rem] flex-col rounded-[1.75rem] p-[clamp(1.5rem,2.4vw,2rem)] text-white outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2`}
                    style={{ "--s": i } as CSSProperties}
                  >
                    <span aria-hidden className="sol-orb sol-orb-a" />
                    <span aria-hidden className="sol-orb sol-orb-b" />

                    <span className="sol-icon relative grid size-12 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/20 backdrop-blur-sm">
                      <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                    </span>

                    <h3 className="mt-auto pt-10 text-[1.4rem] font-semibold tracking-tight">{a.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-white/80">{a.text}</p>

                    <span className="mt-7 inline-flex items-center gap-2 text-sm font-semibold">
                      Explore
                      <ArrowRight className="sol-arrow size-4" strokeWidth={2.25} aria-hidden />
                    </span>
                  </Link>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
