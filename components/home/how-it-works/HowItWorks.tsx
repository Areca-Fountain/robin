"use client";

import type { CSSProperties } from "react";
import {
  BadgeCheck,
  Building2,
  Check,
  Lock,
  ScanSearch,
  Upload,
  UserCheck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import GradientASCII from "@/components/ui/GradientASCII";
import SpotlightCard from "@/components/ui/SpotlightCard";
import Reveal from "@/components/motion/Reveal";

/**
 * "Three parties. One trusted record." - third panel of the home page, sitting
 * under the white TrustHero (rotating icons) section.
 *
 *   background : GradientASCII (WebGL) in the Robin blues, masked so it fades
 *                out at the top and bottom edges
 *   cards      : SpotlightCard, one per party
 *   bottom     : the four-step flow as connected pills
 *
 * Like the other home panels it is a "sheet": it slides up over the section
 * above (negative margin + rounded top) and HomeSections slides over it.
 */

// Robin brand ramp: deep navy -> brand navy -> brand blue -> pale sky.
// (the shader blends these in Lab space, dark -> light as the glow intensifies)
const ASCII_COLORS = ["#0a2a66", "#0f3d8a", "#0088eb", "#a8dcff"];

interface Step {
  n: string;
  icon: LucideIcon;
  title: string;
  text: string;
  points: string[];
}

const STEPS: Step[] = [
  {
    n: "01",
    icon: Upload,
    title: "Employers issue",
    text: "An employer generates a service letter via Robin AI, bulk Excel upload, or custom templates. The PDF fingerprint is locked on Cardano while a salted commitment is recorded on Midnight.",
    points: ["Robin AI & Excel bulk issuance", "Cardano SHA-256 hash lock", "One-click on-chain revocation"],
  },
  {
    n: "02",
    icon: Wallet,
    title: "Employees hold",
    text: "The employee receives their signed PDF and private credential package directly in their wallet. Personal details like NIC and salary stay off-chain, never stored in Robin's database.",
    points: ["Local wallet & credential file", "Selective zero-knowledge proofs", "Hides NIC, salary & exact dates"],
  },
  {
    n: "03",
    icon: ScanSearch,
    title: "Verifiers confirm",
    text: "Recruiters, agencies, and embassies scan the QR code for instant Cardano authenticity, or request a Midnight ZK proof to confirm specific claims like tenure or role.",
    points: ["Instant QR & PDF integrity check", "Consent-backed ZK claim proofs", "Verified company badge status"],
  },
];

const FLOW: { icon: LucideIcon; label: string }[] = [
  { icon: Building2, label: "Employer HR" },
  { icon: Lock, label: "Dual-Chain Lock" },
  { icon: UserCheck, label: "Employee Consent" },
  { icon: BadgeCheck, label: "Verified Proof" },
];

const TITLE = "Three parties. One trusted record.";

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="relative isolate z-20 -mt-[clamp(2rem,5vw,4rem)] scroll-mt-24 overflow-hidden rounded-t-[clamp(2rem,6vw,5rem)] bg-[#040a18] pb-[clamp(6.5rem,11vw,10rem)] pt-[clamp(4rem,8vw,7rem)] shadow-[0_-20px_60px_rgba(0,0,0,0.45)]"
    >
      {/* ASCII gradient background. It listens for the pointer on `window`, so
          hover scramble + click ripple still work underneath the cards. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-20 [mask-image:linear-gradient(to_bottom,transparent,#000_16%,#000_78%,transparent)]"
      >
        <GradientASCII
          colors={ASCII_COLORS}
          shape="horizon"
          cellSize={16}
          density={0.7}
          glyphOpacity={0.7}
          glow={0.25}
          gradientOpacity={0.55}
          grain={0.05}
          flicker={0.2}
          softness={0.55}
          flow={0.5}
          speed={0.8}
          scrambleRadius={0.1}
          clickEffect="wave"
          dpr={1.5}
        />
      </div>

      {/* dark pool behind the heading so the text always reads cleanly */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(55%_32%_at_50%_16%,rgba(4,10,24,0.88),transparent)]"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        {/* header */}
        <Reveal className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="hiw-eyebrow text-xs font-semibold uppercase tracking-[0.22em] text-sky-400">
            How it works
          </div>
          <h2 className="mt-5 text-[clamp(2.1rem,5.6vw,4.25rem)] font-bold leading-[1.04] tracking-[-0.04em]">
            <span className="sr-only">{TITLE}</span>
            <span aria-hidden>
              {TITLE.split(" ").map((word, i) => (
                <span
                  key={i}
                  className="hiw-word bg-gradient-to-b from-white via-white to-neutral-300 bg-clip-text text-transparent"
                  style={{ "--w": i } as CSSProperties}
                >
                  {word}
                  {i < TITLE.split(" ").length - 1 ? "\u00A0" : ""}
                </span>
              ))}
            </span>
          </h2>
          <p className="hiw-sub mt-5 max-w-2xl text-[clamp(1rem,1.6vw,1.2rem)] leading-relaxed text-sky-100/75">
            Robin lets employers issue tamper-proof service letters, puts professionals in control of their private
            career data, and gives verifiers instant, consent-backed proof.
          </p>
        </Reveal>

        {/* cards */}
        <ol className="mt-[clamp(2.5rem,5vw,4.5rem)] grid list-none grid-cols-1 gap-5 md:grid-cols-3">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <li key={step.n} className="hiw-lift h-full">
                <Reveal delay={i * 140} className="hiw-pop h-full">
                  <SpotlightCard
                    theme="dark"
                    spotlightColor="#7cc4ff"
                    intensity={0.14}
                    spotlightSize={280}
                    softness={0.7}
                    borderGlow={0.7}
                    proximity={90}
                    className="flex h-full flex-col"
                    style={
                      {
                        padding: "clamp(1.4rem, 2.4vw, 2rem)",
                        "--spotlight-card-surface": "rgba(12, 22, 44, 0.86)",
                        "--spotlight-card-border": "rgba(148, 197, 255, 0.12)",
                      } as CSSProperties
                    }
                  >
                    <div className="flex items-start justify-between">
                      <span className="hiw-icon relative grid size-11 place-items-center rounded-xl border border-white/10 bg-white/[0.06] text-sky-200" style={{ "--i": i } as CSSProperties}>
                        <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                      </span>
                      <span
                        aria-hidden
                        className="hiw-num select-none text-[3.25rem] font-bold leading-none tracking-tighter text-white/[0.07]"
                      >
                        {step.n}
                      </span>
                    </div>

                    <h3 className="mt-6 text-xl font-semibold tracking-tight text-white">{step.title}</h3>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-400">{step.text}</p>

                    <ul className="hiw-points mt-6 space-y-3 border-t border-white/10 pt-5">
                      {step.points.map((point, j) => (
                        <li
                          key={point}
                          className="hiw-point flex items-center gap-3 text-sm text-slate-200"
                          style={{ "--p": j } as CSSProperties}
                        >
                          <span className="hiw-check grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/20">
                            <Check className="size-3" strokeWidth={3} aria-hidden />
                          </span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </SpotlightCard>
                </Reveal>
              </li>
            );
          })}
        </ol>

        {/* end-to-end flow */}
        <Reveal delay={200} className="hiw-flow mt-[clamp(2rem,4vw,3.5rem)]">
          <ol className="flex list-none flex-wrap items-center justify-center gap-y-3">
            {FLOW.map((item, i) => {
              const Icon = item.icon;
              return (
                <li key={item.label} className="flex items-center" style={{ "--f": i } as CSSProperties}>
                  <span className="hiw-pill inline-flex items-center gap-2 rounded-full border border-sky-300/20 bg-[#0a1630]/90 px-3.5 py-1.5 text-xs font-medium text-slate-100 backdrop-blur-sm sm:text-sm">
                    <Icon className="size-3.5 text-sky-400" strokeWidth={2} aria-hidden />
                    {item.label}
                  </span>
                  {i < FLOW.length - 1 && (
                    <span
                      aria-hidden
                      className="hiw-link mx-1 h-px w-6 bg-gradient-to-r from-sky-400/10 via-sky-400/50 to-sky-400/10 sm:mx-2 sm:w-12 lg:w-24"
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </Reveal>
      </div>
    </section>
  );
}
