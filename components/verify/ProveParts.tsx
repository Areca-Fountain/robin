"use client";

// Small animated pieces for the employee proof page (/prove/[id]).
// Visual language matches PrivateParts.tsx (verifier side): navy #0f3d8a, blue #0088eb, sky #38bdf8.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, Lock } from "lucide-react";
import "./prove.css";

const vars = (o: Record<string, string | number>) => o as CSSProperties;

/* ------------------------------------------------------------------ */
/* Stepper: Read the request -> Add your letter -> Prove               */
/* ------------------------------------------------------------------ */

const STEPS = ["Read the request", "Add your letter", "Prove it"] as const;

/** current: 0..2 = that step is active, 3 = everything done */
export function ProveStepper({ current }: { current: 0 | 1 | 2 | 3 }) {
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
/* TiltCard: follows the pointer with a soft glare                     */
/* ------------------------------------------------------------------ */

export function TiltCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${((px - 0.5) * 9).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - py) * 9).toFixed(2)}deg`);
    el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
    setActive(true);
  }

  function onLeave() {
    const el = ref.current;
    if (el) {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    }
    setActive(false);
  }

  return (
    <div ref={ref} data-active={active} onPointerMove={onMove} onPointerLeave={onLeave} className={`pv-tilt relative ${className}`}>
      {children}
      <span className="pv-glare" aria-hidden="true" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ProofEngine: shown while the proof is being made                    */
/* Your letter  --(stays here)-->  proof  -->  Midnight (answer only)  */
/* ------------------------------------------------------------------ */

const MESSAGES = [
  "Your letter stays on this device",
  "Building a zero-knowledge proof",
  "Only the yes or no is published",
  "Proofs can take about a minute",
] as const;

export function ProofEngine({ phase }: { phase: "wallet" | "proving" }) {
  const [seconds, setSeconds] = useState(0);
  const [msg, setMsg] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    const m = setInterval(() => setMsg((i) => (i + 1) % MESSAGES.length), 2800);
    return () => {
      clearInterval(t);
      clearInterval(m);
    };
  }, []);

  const proving = phase === "proving";
  const mm = Math.floor(seconds / 60);
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="vf-fade rounded-3xl bg-gradient-to-b from-[#0f3d8a] to-[#0a2a63] p-5 text-sky-50 sm:p-7" role="status" aria-live="polite">
      <svg viewBox="0 0 360 120" className="mx-auto w-full max-w-md" aria-hidden="true">
        {/* links */}
        <line x1="72" y1="60" x2="148" y2="60" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" className={proving ? "pv-flow" : "pv-flow pv-flow--off"} />
        <line x1="212" y1="60" x2="288" y2="60" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" className={proving ? "pv-flow" : "pv-flow pv-flow--off"} />

        {/* packets that travel along the links */}
        {proving &&
          [0, 0.5, 1].map((d) => (
            <g key={d}>
              <circle cx="76" cy="60" r="3.2" fill="#bae6fd" className="pv-packet" style={vars({ "--dx": "68px", "--d": `${d}s` })} />
              <circle cx="216" cy="60" r="3.2" fill="#fff" className="pv-packet" style={vars({ "--dx": "68px", "--d": `${d + 0.25}s` })} />
            </g>
          ))}

        {/* left: letter (never leaves) */}
        <g>
          <rect x="22" y="30" width="50" height="60" rx="9" fill="#12408f" stroke="#38bdf8" strokeOpacity="0.5" />
          <rect x="31" y="42" width="32" height="4" rx="2" fill="#38bdf8" opacity="0.7" />
          <rect x="31" y="52" width="26" height="4" rx="2" fill="#38bdf8" opacity="0.45" />
          <rect x="31" y="62" width="30" height="4" rx="2" fill="#38bdf8" opacity="0.45" />
          <rect x="31" y="72" width="18" height="4" rx="2" fill="#38bdf8" opacity="0.3" />
        </g>

        {/* middle: the proof */}
        <g className={proving ? "pv-node-pulse" : ""}>
          <circle cx="180" cy="60" r="30" fill="#0b2c6b" stroke="#38bdf8" strokeOpacity="0.55" />
          <circle cx="180" cy="60" r="38" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 9" strokeLinecap="round" className={proving ? "pv-orbit" : ""} />
          <circle cx="180" cy="60" r="45" fill="none" stroke="#0088eb" strokeOpacity="0.8" strokeWidth="1.5" strokeDasharray="14 12" strokeLinecap="round" className={proving ? "pv-orbit pv-orbit--rev" : ""} />
          <rect x="168" y="58" width="24" height="18" rx="5" fill="#38bdf8" />
          <path d="M173 58 v-5 a7 7 0 0 1 14 0 v5" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="180" cy="66" r="2.6" fill="#0b2c6b" />
        </g>

        {/* right: Midnight (answer only) */}
        <g opacity={proving ? 1 : 0.5} style={{ transition: "opacity .6s" }}>
          <circle cx="318" cy="60" r="28" fill="#12408f" stroke="#38bdf8" strokeOpacity="0.5" />
          <image href="/logos/midnight.svg" x="304" y="46" width="28" height="28" />
        </g>
      </svg>

      <div className="mt-1 grid grid-cols-3 text-center text-[11px] font-medium uppercase tracking-wider text-sky-200/80">
        <span>Your letter</span>
        <span>Proof</span>
        <span>Midnight</span>
      </div>

      <div className="mt-6 text-center">
        <p className="text-base font-semibold text-white">{proving ? "Making your proof" : "Waiting for your wallet"}</p>
        <p key={proving ? msg : "w"} className="pv-msg mt-1 min-h-5 text-sm text-sky-100/90">
          {proving ? MESSAGES[msg] : "Approve the request in your Lace wallet to continue"}
        </p>
        <p className="mt-3 font-mono text-xs tabular-nums text-sky-300/80">
          {mm}:{ss}
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Success sparks (burst behind the padlock)                           */
/* ------------------------------------------------------------------ */

const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  const r = 70 + (i % 3) * 18;
  return {
    x: Math.round(Math.cos(a) * r),
    y: Math.round(Math.sin(a) * r),
    c: ["#38bdf8", "#0088eb", "#10b981", "#bae6fd"][i % 4],
    d: 0.45 + (i % 5) * 0.05,
  };
});

export function SuccessBurst() {
  return (
    <span className="pointer-events-none absolute inset-0" aria-hidden="true">
      <span className="pv-glow-ring absolute inset-0 rounded-full border-2 border-[#38bdf8]" />
      {SPARKS.map((s, i) => (
        <i key={i} className="pv-spark" style={vars({ "--x": `${s.x}px`, "--y": `${s.y}px`, "--d": `${s.d}s`, background: s.c })} />
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Tiny helpers                                                         */
/* ------------------------------------------------------------------ */

/** A row in the "what stays private" list: a lock that wiggles on hover and a shimmering redaction bar. */
export function PrivateRow({ label, width, i }: { label: string; width: string; i: number }) {
  return (
    <li className="vp-hidden-row vf-row flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2" style={vars({ "--i": i })}>
      <Lock className="vp-lock size-4 shrink-0 text-[#0f3d8a]" aria-hidden="true" />
      <span className="w-28 shrink-0 text-sm text-slate-600">{label}</span>
      <span className={`vp-redact h-4 ${width}`} aria-label="hidden" role="img" />
    </li>
  );
}
