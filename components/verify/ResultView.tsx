"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, RotateCcw, ShieldCheck, BadgeCheck, CircleAlert } from "lucide-react";
import type { VerifyResponse, VerifyStatus } from "@/components/VerifyResult";

export const STATUS_THEME: Record<
  VerifyStatus,
  { title: string; stamp: string; color: string; soft: string; text: string; ring: string }
> = {
  valid: { title: "Letter verified", stamp: "VERIFIED", color: "#10b981", soft: "#ecfdf5", text: "text-emerald-700", ring: "border-emerald-500" },
  revoked: { title: "Letter revoked", stamp: "REVOKED", color: "#f59e0b", soft: "#fffbeb", text: "text-amber-700", ring: "border-amber-500" },
  tampered: { title: "Letter does not match", stamp: "MISMATCH", color: "#ef4444", soft: "#fef2f2", text: "text-red-700", ring: "border-red-500" },
  not_found: { title: "No record found", stamp: "NOT FOUND", color: "#64748b", soft: "#f1f5f9", text: "text-slate-600", ring: "border-slate-400" },
};

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

/** Animated badge: ring draws itself, glyph draws itself, valid also gets ripples + a particle burst. */
export function StatusBadge({ status }: { status: VerifyStatus }) {
  const { color } = STATUS_THEME[status];
  const particles = Array.from({ length: 22 }, (_, i) => {
    const angle = (i / 22) * Math.PI * 2 + (i % 2) * 0.12;
    const dist = 78 + (i % 4) * 16;
    return {
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      color: ["#10b981", "#0088eb", "#38bdf8", "#0f3d8a", "#a7f3d0"][i % 5],
      size: 5 + (i % 3) * 2,
    };
  });

  return (
    <div className={`relative h-[104px] w-[104px] shrink-0 ${status === "tampered" ? "vf-shake" : ""}`} aria-hidden="true">
      {status === "valid" && (
        <>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="vf-ripple absolute inset-0 rounded-full border-2"
              style={{ borderColor: color, animationDelay: `${0.55 + i * 0.4}s` }}
            />
          ))}
          {particles.map((p, i) => (
            <span
              key={i}
              className="vf-particle absolute left-1/2 top-1/2 rounded-full"
              style={
                {
                  width: p.size,
                  height: p.size,
                  marginLeft: -p.size / 2,
                  marginTop: -p.size / 2,
                  background: p.color,
                  "--x": `${p.x}px`,
                  "--y": `${p.y}px`,
                  animationDelay: `${0.7 + (i % 5) * 0.03}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </>
      )}

      <svg viewBox="0 0 120 120" className="vf-badge-pop absolute inset-0 h-full w-full">
        <circle cx="60" cy="60" r="54" fill={color} opacity="0.12" />
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          transform="rotate(-90 60 60)"
          className="vf-draw"
          style={{ "--len": 340, "--delay": "0.1s" } as React.CSSProperties}
        />
        {status === "valid" && (
          <path
            d="M38 62 L54 78 L84 44"
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="vf-draw"
            style={{ "--len": 90, "--delay": "0.65s" } as React.CSSProperties}
          />
        )}
        {status === "tampered" && (
          <path
            d="M43 43 L77 77 M77 43 L43 77"
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            className="vf-draw"
            style={{ "--len": 100, "--delay": "0.65s" } as React.CSSProperties}
          />
        )}
        {status === "revoked" && (
          <>
            <path d="M60 36 V66" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" className="vf-draw" style={{ "--len": 40, "--delay": "0.65s" } as React.CSSProperties} />
            <circle cx="60" cy="83" r="5.5" fill={color} className="vf-pop-late" />
          </>
        )}
        {status === "not_found" && (
          <>
            <path d="M46 49 C46 38 74 38 74 51 C74 62 60 62 60 72" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" className="vf-draw" style={{ "--len": 80, "--delay": "0.65s" } as React.CSSProperties} />
            <circle cx="60" cy="86" r="5.5" fill={color} className="vf-pop-late" />
          </>
        )}
      </svg>
    </div>
  );
}

export default function ResultView({
  result,
  hash,
  onReset,
}: {
  result: VerifyResponse;
  hash: string | null;
  onReset: () => void;
}) {
  const theme = STATUS_THEME[result.status];
  const [copied, setCopied] = useState(false);
  let row = 0;
  const nextRow = () => ({ "--i": row++ }) as React.CSSProperties;

  async function copyHash() {
    if (!hash) return;
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard can be blocked; ignore */
    }
  }

  const checks =
    result.status === "valid"
      ? [
          "The PDF’s fingerprint matches the letter that was issued",
          "The record exists on the Cardano blockchain",
          "It was signed by the issuing company’s wallet",
          "It is registered in the Robin contract and has not been revoked",
        ]
      : [];

  return (
    <div role="status" aria-live="polite">
      <div className="flex items-center gap-5">
        <StatusBadge status={result.status} />
        <div className="min-w-0">
          <h2 className={`vf-row text-2xl font-bold tracking-tight sm:text-3xl ${theme.text}`} style={nextRow()}>
            {theme.title}
          </h2>
          <p className="vf-row mt-1.5 text-[15px] leading-relaxed text-slate-600" style={nextRow()}>
            {result.message}
          </p>
        </div>
      </div>

      {result.letter && (
        <dl className="mt-6 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/60 text-sm">
          <div className="vf-row grid grid-cols-[7.5rem_1fr] gap-3 px-4 py-3" style={nextRow()}>
            <dt className="text-slate-500">Company</dt>
            <dd className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
              {result.letter.companyName}
              {result.letter.companyVerified !== undefined && (
                <span
                  className={`vf-shine inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold text-white ${
                    result.letter.companyVerified ? "bg-gradient-to-r from-[#0f3d8a] to-[#0088eb]" : "bg-slate-500"
                  }`}
                >
                  {result.letter.companyVerified ? <BadgeCheck className="size-3.5" /> : <CircleAlert className="size-3.5" />}
                  {result.letter.companyVerified ? "Verified by Robin" : "Not verified yet"}
                </span>
              )}
            </dd>
          </div>
          <div className="vf-row grid grid-cols-[7.5rem_1fr] gap-3 px-4 py-3" style={nextRow()}>
            <dt className="text-slate-500">Employee</dt>
            <dd className="font-semibold text-slate-900">{result.letter.employeeName}</dd>
          </div>
          {result.letter.position && (
            <div className="vf-row grid grid-cols-[7.5rem_1fr] gap-3 px-4 py-3" style={nextRow()}>
              <dt className="text-slate-500">Position</dt>
              <dd className="font-semibold text-slate-900">{result.letter.position}</dd>
            </div>
          )}
          <div className="vf-row grid grid-cols-[7.5rem_1fr] gap-3 px-4 py-3" style={nextRow()}>
            <dt className="text-slate-500">Issued</dt>
            <dd className="font-semibold text-slate-900">{formatDate(result.letter.issuedAt)}</dd>
          </div>
          {result.txHash && (
            <div className="vf-row grid grid-cols-[7.5rem_1fr] gap-3 px-4 py-3" style={nextRow()}>
              <dt className="text-slate-500">Blockchain record</dt>
              <dd className="min-w-0">
                <a
                  href={`https://preprod.cardanoscan.io/transaction/${result.txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-full items-center gap-1.5 font-mono text-xs text-[#0f3d8a] underline-offset-2 hover:underline"
                >
                  <span className="truncate">{result.txHash}</span>
                  <ExternalLink className="size-3.5 shrink-0" />
                </a>
              </dd>
            </div>
          )}
        </dl>
      )}

      {checks.length > 0 && (
        <ul className="mt-5 space-y-2">
          {checks.map((c) => (
            <li key={c} className="vf-row flex items-start gap-2.5 text-sm text-slate-700" style={nextRow()}>
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                <Check className="size-3.5" strokeWidth={3} />
              </span>
              {c}
            </li>
          ))}
        </ul>
      )}

      {hash && (
        <div className="vf-row mt-5 flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2" style={nextRow()}>
          <ShieldCheck className="size-4 shrink-0 text-[#0f3d8a]" aria-hidden="true" />
          <span className="shrink-0 text-xs font-semibold text-slate-600">SHA-256</span>
          <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-500" title={hash}>
            {hash}
          </span>
          <button
            type="button"
            onClick={() => void copyHash()}
            className="shrink-0 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-white hover:text-[#0f3d8a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb]"
            aria-label="Copy fingerprint"
          >
            {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
          </button>
        </div>
      )}

      <div className="vf-row mt-6 flex flex-wrap items-center gap-3" style={nextRow()}>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-full bg-[#0f3d8a] px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#0f3d8a]/90 hover:shadow-[0_8px_24px_rgba(15,61,138,0.35)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb] focus-visible:ring-offset-2 active:scale-[0.98]"
        >
          <RotateCcw className="size-4" />
          Verify another letter
        </button>
        <a href="/verify-private" className="text-sm text-slate-500 underline-offset-2 hover:text-[#0f3d8a] hover:underline">
          Verify privately instead
        </a>
      </div>
    </div>
  );
}
