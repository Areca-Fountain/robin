"use client";

/**
 * Robin loaders.
 *
 * Every kind of wait in the app gets its own scene:
 *   company   -> orbit of nodes around the bird      (dashboard boot)
 *   registrar -> a letter is written, then sealed    (registrar portal boot)
 *   account   -> shield being scanned                (role / account check)
 *   chain     -> pulse hopping across blocks         (blockchain lookups)
 *   proof     -> padlock clicking open               (zero-knowledge proof pages)
 *   page      -> the bird in flight                  (generic route / Suspense)
 *
 * Plus <InlineSpinner/> for buttons, <StepSpinner/> for steppers and a family
 * of shimmer skeletons for lists, cards, analytics, QR codes and the navbar.
 */

import Image from "next/image";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./loaders.css";

export type ScreenLoaderVariant = "company" | "registrar" | "account" | "chain" | "proof" | "page";

const vars = (o: Record<string, string | number>) => o as CSSProperties;

function Bird({ className }: { className?: string }) {
  return (
    <Image src="/robin-bird.png" alt="" width={345} height={343} className={cn("rl-bird", className)} priority />
  );
}

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */

function CompanyScene() {
  return (
    <div className="rl-scene rl-orbit" aria-hidden>
      <span className="rl-orbit__glow" />
      <svg className="rl-orbit__ring" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="58" fill="none" stroke="rgba(15,61,138,0.28)" strokeWidth="1.5" strokeDasharray="1 8" strokeLinecap="round" />
      </svg>
      <svg className="rl-orbit__ring rl-orbit__ring--b" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="58" fill="none" stroke="rgba(0,136,235,0.35)" strokeWidth="1.5" strokeDasharray="16 10" strokeLinecap="round" />
      </svg>
      <span className="rl-orbit__arc" />
      <span className="rl-orbit__spin" style={vars({ "--t": "3.4s", inset: "0.3rem" })}>
        <i style={vars({ "--s": "0.55rem" })} />
      </span>
      <span className="rl-orbit__spin" style={vars({ "--t": "5.6s", inset: "0.95rem", animationDirection: "reverse" })}>
        <i style={vars({ "--s": "0.42rem", "--c": "#38bdf8" })} />
      </span>
      <span className="rl-orbit__spin" style={vars({ "--t": "7.8s", inset: "0.1rem", animationDelay: "-2s" })}>
        <i style={vars({ "--s": "0.34rem", "--c": "#0f3d8a" })} />
      </span>
      <Bird className="w-14 rl-bob" />
    </div>
  );
}

function RegistrarScene() {
  return (
    <div className="rl-scene rl-stamp" aria-hidden>
      <div className="rl-stamp__paper">
        <span className="rl-stamp__line" style={vars({ "--d": "0s" })} />
        <span className="rl-stamp__line" style={vars({ "--d": "0.28s" })} />
        <span className="rl-stamp__line" style={vars({ "--d": "0.56s" })} />
        <span className="rl-stamp__line" style={vars({ "--d": "0.84s" })} />
      </div>
      <span className="rl-stamp__ripple" />
      <span className="rl-stamp__seal">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
    </div>
  );
}

function AccountScene() {
  return (
    <div className="rl-scene rl-shield" aria-hidden>
      <div className="rl-shield__box">
        <span className="rl-shield__corner rl-shield__corner--tl" />
        <span className="rl-shield__corner rl-shield__corner--tr" />
        <span className="rl-shield__corner rl-shield__corner--bl" />
        <span className="rl-shield__corner rl-shield__corner--br" />
        <svg className="rl-shield__svg" viewBox="0 0 100 112">
          <defs>
            <linearGradient id="rl-shield-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#38bdf8" />
              <stop offset="1" stopColor="#0f3d8a" />
            </linearGradient>
          </defs>
          <path className="rl-shield__fill" d="M50 6 L90 20 V54 C90 80 72 99 50 106 C28 99 10 80 10 54 V20 Z" />
          <path className="rl-shield__stroke" d="M50 6 L90 20 V54 C90 80 72 99 50 106 C28 99 10 80 10 54 V20 Z" />
        </svg>
        <div className="rl-shield__clip">
          <span className="rl-shield__scan" />
        </div>
        <Image src="/robin-bird.png" alt="" width={345} height={343} className="rl-shield__bird" priority />
      </div>
    </div>
  );
}

function Hash() {
  const [text, setText] = useState("0x··············");
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      let t = "0x";
      for (let i = 0; i < 14; i++) t += "0123456789abcdef"[Math.floor(Math.random() * 16)];
      setText(t);
    }, 90);
    return () => window.clearInterval(id);
  }, []);
  return <div className="rl-hash" aria-hidden>{text}</div>;
}

function ChainScene() {
  const blocks = [0, 1, 2, 3];
  return (
    <div className="flex flex-col items-center gap-4" aria-hidden>
      <div className="rl-chain">
        {blocks.map((i) => (
          <div key={i} className="flex items-center">
            <div className="rl-chain__block" style={vars({ "--d": `${i * 0.5}s` })}>
              <i />
              <i />
              <i />
            </div>
            {i < blocks.length - 1 && (
              <div className="rl-chain__link">
                <i style={vars({ "--d": `${i * 0.5 + 0.2}s` })} />
              </div>
            )}
          </div>
        ))}
      </div>
      <Hash />
    </div>
  );
}

const STARS = [
  { l: "6%", t: "30%", s: "5px", d: "0s" },
  { l: "88%", t: "22%", s: "4px", d: "0.5s" },
  { l: "14%", t: "78%", s: "4px", d: "1.1s" },
  { l: "84%", t: "74%", s: "6px", d: "0.3s" },
  { l: "48%", t: "4%", s: "4px", d: "1.5s" },
  { l: "70%", t: "92%", s: "3px", d: "0.9s" },
];

function ProofScene() {
  return (
    <div className="rl-scene rl-lock" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span key={i} className="rl-lock__ring" style={vars({ "--d": `${i}s` })} />
      ))}
      {STARS.map((s, i) => (
        <span key={i} className="rl-lock__star" style={vars({ left: s.l, top: s.t, "--s": s.s, "--d": s.d })} />
      ))}
      <div className="rl-lock__wrap">
        <span className="rl-lock__shackle" />
        <span className="rl-lock__body" />
      </div>
    </div>
  );
}

function PageScene() {
  return (
    <div className="rl-scene rl-flight" aria-hidden>
      <span className="rl-flight__streak" style={vars({ top: "34%", width: "2.4rem", "--d": "0s" })} />
      <span className="rl-flight__streak" style={vars({ top: "50%", width: "3.2rem", "--d": "0.5s" })} />
      <span className="rl-flight__streak" style={vars({ top: "66%", width: "2rem", "--d": "1s" })} />
      <span className="rl-flight__shadow" />
      <div className="rl-flight__bird">
        <Bird className="w-14" />
      </div>
    </div>
  );
}

const SCENES: Record<ScreenLoaderVariant, () => ReactNode> = {
  company: CompanyScene,
  registrar: RegistrarScene,
  account: AccountScene,
  chain: ChainScene,
  proof: ProofScene,
  page: PageScene,
};

/* ------------------------------------------------------------------ */
/* ScreenLoader                                                        */
/* ------------------------------------------------------------------ */

export function ScreenLoader({
  variant = "page",
  label,
  messages,
  hint,
  fill = false,
  className,
}: {
  variant?: ScreenLoaderVariant;
  /** Main line, without the trailing ellipsis (it animates). */
  label?: string;
  /** Optional rotating lines shown instead of `label`, one every ~2s. */
  messages?: string[];
  hint?: string;
  /** Center inside a tall block (use for route-level / Suspense fallbacks). */
  fill?: boolean;
  className?: string;
}) {
  const [idx, setIdx] = useState(0);
  const list = messages && messages.length > 0 ? messages : null;

  useEffect(() => {
    if (!list || list.length < 2) return;
    const id = window.setInterval(() => setIdx((i) => (i + 1) % list.length), 2200);
    return () => window.clearInterval(id);
  }, [list]);

  const text = list ? list[idx % list.length] : label;
  const Scene = SCENES[variant];

  return (
    <div className={cn("rl rl-stage", fill && "rl-fill", className)} role="status" aria-live="polite">
      <Scene />
      {text && (
        <p className="rl-label">
          <span key={text} className="rl-msg">
            {text}
          </span>
          <span className="rl-dots" aria-hidden />
        </p>
      )}
      {hint && <p className="rl-hint">{hint}</p>}
      <span className="sr-only">Loading</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small spinners                                                      */
/* ------------------------------------------------------------------ */

/** Drop-in for lucide's <Loader2 className="size-4 animate-spin"/> inside buttons. Inherits currentColor. */
export function InlineSpinner({ className }: { className?: string }) {
  return (
    <svg className={cn("rl-spinner size-4", className)} viewBox="0 0 24 24" aria-hidden>
      <circle className="rl-spinner__track" cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="9" pathLength={60} />
    </svg>
  );
}

/** Active-step marker for the vertical steppers. Fills its parent. */
export function StepSpinner() {
  return (
    <span className="rl rl-step" aria-hidden>
      <span className="absolute inset-0 rounded-full border-[3px] border-robin-blue/20" />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Skeletons                                                           */
/* ------------------------------------------------------------------ */

export function Skel({ className, round, delay = 0 }: { className?: string; round?: boolean; delay?: number }) {
  return <div className={cn("rl-skel", round && "rl-skel--round", className)} style={vars({ "--d": `${delay}s` })} aria-hidden />;
}

/** Rows with an avatar and two text lines. For team / people lists. */
export function SkeletonList({ rows = 3, label = "Loading", className }: { rows?: number; label?: string; className?: string }) {
  return (
    <div className={cn("space-y-3", className)} role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-2xl border border-robin-navy/10 bg-white/60 p-4">
          <Skel round className="size-11 shrink-0" delay={i * 0.12} />
          <div className="flex-1 space-y-2">
            <Skel className="h-3.5 w-2/5" delay={i * 0.12 + 0.05} />
            <Skel className="h-3 w-3/5" delay={i * 0.12 + 0.1} />
          </div>
          <Skel className="hidden h-8 w-20 rounded-full sm:block" delay={i * 0.12 + 0.15} />
        </div>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

/** Submission-style rows: icon tile, title, status pill. */
export function SkeletonCards({ count = 3, height = "h-20", label = "Loading", className }: { count?: number; height?: string; label?: string; className?: string }) {
  return (
    <div className={cn("space-y-3", className)} role="status" aria-label={label}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={cn("flex items-center gap-4 rounded-2xl border border-robin-navy/10 bg-white/60 px-4", height)}>
          <Skel className="size-12 shrink-0 rounded-xl" delay={i * 0.12} />
          <div className="flex-1 space-y-2">
            <Skel className="h-3.5 w-1/2" delay={i * 0.12 + 0.06} />
            <Skel className="h-3 w-3/4" delay={i * 0.12 + 0.12} />
          </div>
          <Skel round className="h-6 w-20 shrink-0" delay={i * 0.12 + 0.18} />
        </div>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

const BARS = [0.35, 0.6, 0.45, 0.8, 0.55, 0.95, 0.7, 0.5, 0.85, 0.4, 0.75, 0.6];

/** Analytics dashboard placeholder: stat cards with living bars + a big chart. */
export function SkeletonAnalytics({ label = "Loading analytics" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rl-skel-card h-44">
            <Skel className="h-3 w-1/3" delay={i * 0.1} />
            <Skel className="mt-3 h-8 w-1/2" delay={i * 0.1 + 0.05} />
            <div className="mt-4 h-14">
              <div className="rl-skel-bars">
                {BARS.slice(0, 9).map((h, j) => (
                  <i key={j} style={vars({ "--d": `${(j + i) * 0.1}s`, "--lo": h * 0.4, "--hi": h })} />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="rl-skel-card h-80">
        <Skel className="h-4 w-48" />
        <div className="mt-6 h-56">
          <div className="rl-skel-bars" style={{ gap: "0.6rem" }}>
            {BARS.map((h, j) => (
              <i key={j} style={vars({ "--d": `${j * 0.09}s`, "--lo": h * 0.3, "--hi": h })} />
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

/** Letter-format cards: a header card plus a paper preview that is "written" line by line. */
export function SkeletonFormats({ label = "Loading formats" }: { label?: string }) {
  return (
    <div className="space-y-5" role="status" aria-label={label}>
      <div className="rl-skel-card flex items-center gap-4">
        <Skel className="size-14 shrink-0 rounded-2xl" />
        <div className="flex-1 space-y-2.5">
          <Skel className="h-4 w-1/3" delay={0.08} />
          <Skel className="h-3 w-2/3" delay={0.16} />
        </div>
        <Skel round className="hidden h-9 w-28 sm:block" delay={0.24} />
      </div>
      <div className="rl-skel-card grid gap-6 md:grid-cols-[1fr_16rem]">
        <div className="space-y-3">
          <Skel className="h-4 w-1/4" />
          {[0, 1, 2, 3, 4].map((i) => (
            <Skel key={i} className="h-11 w-full" delay={0.1 + i * 0.09} />
          ))}
        </div>
        <div className="hidden rounded-2xl border border-robin-navy/10 bg-white p-4 md:block">
          <Skel className="rl-doc-line w-1/2" />
          <div className="mt-4 space-y-2.5">
            {[100, 92, 96, 70, 100, 84, 60].map((w, i) => (
              <div key={i} style={{ width: `${w}%` }}>
                <Skel className="rl-doc-line" delay={i * 0.12} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

/** Private letters rows. */
export function LetterRowsSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" role="status" aria-label="Loading letters">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl border border-robin-navy/10 bg-white/60 p-3">
          <Skel className="h-10 w-8 shrink-0 rounded-md" delay={i * 0.15} />
          <div className="flex-1 space-y-2">
            <Skel className="h-3 w-1/2" delay={i * 0.15 + 0.06} />
            <Skel className="h-2.5 w-4/5" delay={i * 0.15 + 0.12} />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading letters</span>
    </div>
  );
}

/** QR placeholder: modules blink as if a code is being drawn. */
export function QrSkeleton() {
  return (
    <div className="rl-qr" aria-hidden>
      {Array.from({ length: 25 }, (_, i) => (
        <i key={i} style={vars({ "--d": `${((i * 7) % 25) * 0.05}s` })} />
      ))}
    </div>
  );
}

/** Navbar action area while the session resolves. */
export function NavSkeleton() {
  return (
    <div className="flex items-center gap-2" aria-hidden>
      <Skel round className="h-9 w-24 bg-robin-navy/10" />
      <Skel round className="h-9 w-24 bg-robin-navy/10" delay={0.1} />
      <Skel round className="h-9 w-28 bg-robin-blue/20" delay={0.2} />
    </div>
  );
}
