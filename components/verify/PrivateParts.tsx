"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Check } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Small hooks                                                         */
/* ------------------------------------------------------------------ */

/** Current time in ms, refreshed every `ms`. 0 until the first tick (so server and client agree). */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** false at first, true once `ms` have passed. */
export function useAfter(ms: number) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setDone(true), ms);
    return () => clearTimeout(id);
  }, [ms]);
  return done;
}

/* ------------------------------------------------------------------ */
/* Progress stepper (Choose -> Send -> Result)                         */
/* ------------------------------------------------------------------ */

const STEPS = ["Choose a claim", "Send the link", "See the result"] as const;

export function Stepper({ current }: { current: 0 | 1 | 2 }) {
  return (
    <ol className="flex items-center" aria-label="Progress">
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex flex-1 items-center last:flex-none" aria-current={active ? "step" : undefined}>
            <div className="flex items-center gap-2.5">
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-all duration-500 ${
                  done
                    ? "bg-[#0088eb] text-white"
                    : active
                      ? "bg-[#0f3d8a] text-white shadow-[0_0_0_5px_rgba(15,61,138,0.12)]"
                      : "bg-slate-100 text-slate-400"
                }`}
              >
                {done ? <Check className="vf-check-pop size-4" strokeWidth={3} /> : i + 1}
              </span>
              <span className={`hidden text-sm font-medium transition-colors duration-500 sm:block ${active || done ? "text-slate-900" : "text-slate-400"}`}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <span className="mx-3 h-0.5 flex-1 overflow-hidden rounded-full bg-slate-100 sm:mx-4" aria-hidden="true">
                <span
                  className="block h-full origin-left rounded-full bg-gradient-to-r from-[#0088eb] to-[#0f3d8a] transition-transform duration-700 ease-out"
                  style={{ transform: `scaleX(${done ? 1 : 0})` }}
                />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/* Radar: pulses when Robin really checks Midnight                     */
/* ------------------------------------------------------------------ */

export function Radar({ pingKey, checking }: { pingKey: number; checking: boolean }) {
  return (
    <div className="relative mx-auto grid size-52 place-items-center" aria-hidden="true">
      {[1, 0.72, 0.46].map((s) => (
        <span key={s} className="absolute rounded-full border border-[#0f3d8a]/15" style={{ inset: `${(1 - s) * 50}%` }} />
      ))}
      <span className="vp-sweep absolute inset-0 rounded-full" />
      {pingKey > 0 && <span key={pingKey} className="vp-ping absolute inset-0 rounded-full border-2 border-[#0088eb]" />}
      <span
        className={`relative grid size-20 place-items-center rounded-full bg-gradient-to-b from-[#1f4fd1] to-[#0f2f86] shadow-[0_10px_30px_rgba(15,61,138,0.45)] ${
          checking ? "vp-breathe" : ""
        }`}
      >
        <Image src="/logos/midnight.svg" alt="" width={32} height={32} unoptimized className="size-9" />
      </span>
    </div>
  );
}

export function LastChecked({ at }: { at: number | null }) {
  const now = useNow(1000);
  if (!at || !now) return <span>Not checked yet</span>;
  const s = Math.max(0, Math.round((now - at) / 1000));
  return <span>Checked {s < 2 ? "just now" : `${s}s ago`}</span>;
}

/* ------------------------------------------------------------------ */
/* QR code (generated in the browser)                                  */
/* ------------------------------------------------------------------ */

export function QrCode({ text }: { text: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    void import("qrcode")
      .then((mod) => mod.default.toDataURL(text, { margin: 1, width: 240, color: { dark: "#0f3d8a", light: "#ffffff" } }))
      .then((url) => {
        if (!cancelled) setSrc(url);
      })
      .catch(() => {
        /* the link still works without the QR code */
      });
    return () => {
      cancelled = true;
    };
  }, [text]);

  return (
    <div className="relative size-36 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="QR code for the proof link" className="vf-fade size-full" />
      ) : (
        <div className="size-full animate-pulse rounded-xl bg-slate-100" aria-hidden="true" />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Padlock: shackle lifts when the proof checks out                    */
/* ------------------------------------------------------------------ */

export function Padlock({ opens }: { opens: boolean }) {
  return (
    <svg viewBox="0 0 80 88" className={`h-[88px] w-[80px] ${opens ? "" : "vf-shake"}`} aria-hidden="true">
      <path
        d="M24 40 V27 a16 16 0 0 1 32 0 V40"
        fill="none"
        stroke={opens ? "#38bdf8" : "#fca5a5"}
        strokeWidth="7"
        strokeLinecap="round"
        className={opens ? "vp-shackle" : ""}
      />
      <rect x="10" y="38" width="60" height="44" rx="11" fill={opens ? "#0088eb" : "#ef4444"} />
      <circle cx="40" cy="58" r="6" fill="#fff" />
      <rect x="37.5" y="60" width="5" height="12" rx="2.5" fill="#fff" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* "Powered by Midnight"                                               */
/* ------------------------------------------------------------------ */

export function PoweredByMidnight() {
  return (
    <div className="vf-row mx-auto mt-10 flex flex-col items-center gap-2.5 text-center" style={{ "--i": 9 } as React.CSSProperties}>
      <p className="text-sm tracking-wide text-slate-400">Powered by</p>
      <span className="flex items-center gap-3 text-2xl font-medium text-white sm:text-3xl">
        <Image
          src="/logos/midnight.svg"
          alt=""
          width={36}
          height={36}
          unoptimized
          className="size-8 sm:size-9"
          style={{ filter: "drop-shadow(0 0 10px rgba(56,189,248,0.55))" }}
        />
        midnight
      </span>
      <p className="max-w-sm text-xs leading-relaxed text-slate-400">
        Zero-knowledge proofs let an employee confirm one fact without sharing anything else.
      </p>
    </div>
  );
}
