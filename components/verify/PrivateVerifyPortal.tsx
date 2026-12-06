"use client";

// Verifier page (public, no account). The verifier asks for ONE claim, shares the
// link with the employee, then reads the employee's proof straight from Midnight.
// The Midnight logic is unchanged from the original page; this file adds the motion.

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  CalendarClock,
  Check,
  Copy,
  EyeOff,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  UserCheck,
  X,
  Minus as Dash,
} from "lucide-react";
import JudgeSampleFile from "@/components/JudgeSampleFile";
import { ProgressRadial } from "@/components/ui/progress";
import { hashPosition, toHex } from "@/lib/midnight/credential";
import { readReceipt, type ChainReceipt } from "@/lib/midnight/chain-read";
import { StatusBadge } from "./ResultView";
import ScrambleHash from "./ScrambleHash";
import NightSky from "./NightSky";
import { LastChecked, Padlock, PoweredByMidnight, QrCode, Radar, Stepper, useAfter, useNow } from "./PrivateParts";
import { InlineSpinner } from "@/components/loaders";

type Claim = "employment" | "tenure" | "position";

interface VerifyRequest {
  id: string;
  nonce: string;
  claim: Claim;
  min_days: number | null;
  position_hash: string | null;
  status: string;
  expires_at: string;
}

interface IssuerInfo {
  found: boolean;
  companyName?: string | null;
  verified?: boolean;
}

const CLAIM_NUMBER: Record<Claim, number> = { employment: 1, tenure: 2, position: 3 };
const DAY_MS = 24 * 60 * 60 * 1000;

const CLAIMS = [
  { value: "employment", icon: Briefcase, title: "Worked at a company", text: "Confirms they were employed at a registered company." },
  { value: "tenure", icon: CalendarClock, title: "Worked for at least N days", text: "Confirms a minimum length of service." },
  { value: "position", icon: UserCheck, title: "Held a specific position", text: "Confirms an exact job title." },
] as const;

function describe(req: VerifyRequest) {
  if (req.claim === "employment") return "Worked at a company (verified employment)";
  if (req.claim === "tenure") return `Worked for at least ${req.min_days} days`;
  return "Held the exact position you typed";
}

function tenureLabel(days: number) {
  if (!Number.isFinite(days) || days < 1) return "";
  if (days < 30) return `${days} day${days === 1 ? "" : "s"}`;
  const years = Math.floor(days / 365);
  const months = Math.floor((days % 365) / 30);
  const parts = [];
  if (years) parts.push(`${years} year${years === 1 ? "" : "s"}`);
  if (months) parts.push(`${months} month${months === 1 ? "" : "s"}`);
  return `about ${parts.join(" ")}`;
}

/* ------------------------------------------------------------------ */
/* Stage 3: the sealed answer                                          */
/* ------------------------------------------------------------------ */

function ResultStage({
  request,
  issuer,
  answersRequest,
  onReset,
}: {
  request: VerifyRequest;
  issuer: IssuerInfo | null;
  answersRequest: boolean;
  onReset: () => void;
}) {
  const proofValid = answersRequest && !!issuer?.found;
  const showBadge = useAfter(1800);

  const checks = [
    { label: "Proof found on Midnight", ok: true, soft: false },
    { label: "It answers exactly what you asked", ok: answersRequest, soft: false },
    { label: "The issuing company is registered with Robin", ok: !!issuer?.found, soft: false },
    { label: issuer?.verified ? "Company verified by Robin" : "Company not verified by Robin yet", ok: !!issuer?.verified, soft: true },
  ];

  return (
    <div role="status" aria-live="polite">
      {/* headline appears once the checks have run */}
      <div className="flex min-h-[104px] items-center gap-5">
        {showBadge ? <StatusBadge status={proofValid ? "valid" : "tampered"} /> : <span className="size-[104px] shrink-0" aria-hidden="true" />}
        <div className={showBadge ? "vf-fade" : "opacity-0"}>
          <h2 className={`text-2xl font-bold tracking-tight sm:text-3xl ${proofValid ? "text-emerald-700" : "text-red-700"}`}>
            {proofValid ? "Proof valid" : "Not confirmed"}
          </h2>
          <p className="mt-1 text-[15px] text-slate-600">
            {proofValid ? "The employee proved this one fact. Nothing else was shared." : "We could not confirm this claim."}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* seal panel */}
        <div className="rounded-3xl bg-gradient-to-b from-[#0f3d8a] to-[#0a2a63] p-5 text-sky-50">
          <div className="flex items-center gap-4">
            <Padlock opens={proofValid} />
            <p className="text-sm font-semibold text-white">{proofValid ? "Seal opened" : "Seal not opened"}</p>
          </div>
          <ul className="mt-4 space-y-3">
            {checks.map((c, i) => (
              <li key={c.label} className="vp-tick flex items-start gap-2.5 text-sm" style={{ animationDelay: `${0.45 + i * 0.28}s` }}>
                <span
                  className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-white ${
                    c.ok ? "bg-emerald-500" : c.soft ? "bg-slate-400" : "bg-red-500"
                  }`}
                >
                  {c.ok ? <Check className="size-3.5" strokeWidth={3} /> : c.soft ? <Dash className="size-3.5" strokeWidth={3} /> : <X className="size-3.5" strokeWidth={3} />}
                </span>
                {c.label}
              </li>
            ))}
          </ul>
        </div>

        {/* what you can see / what stays hidden */}
        <div className="min-w-0 space-y-5">
          <div>
            <p className="text-sm font-semibold text-slate-500">What you can see</p>
            <div className="relative mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5">
              <p className={`text-[15px] leading-relaxed ${answersRequest ? "text-slate-900" : "text-red-700"}`}>
                {answersRequest ? (
                  <>
                    <strong>Confirmed:</strong> {describe(request)}.
                  </>
                ) : (
                  "The proof found does not match what you asked for."
                )}
              </p>
              {issuer?.found ? (
                <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-700">
                  Issued by <strong>{issuer.companyName ?? "a registered company"}</strong>
                  <span
                    className={`vf-shine rounded-full px-2.5 py-0.5 text-xs font-semibold text-white ${
                      issuer.verified ? "bg-gradient-to-r from-[#0f3d8a] to-[#0088eb]" : "bg-slate-500"
                    }`}
                  >
                    {issuer.verified ? "Robin verified" : "Not verified by Robin"}
                  </span>
                </p>
              ) : (
                <p className="mt-2 text-sm text-red-700">The issuing company is not known to Robin.</p>
              )}
              {/* black bar that wipes away to reveal the answer */}
              {answersRequest && <span className="vp-bar" style={{ "--d": "1.4s" } as React.CSSProperties} aria-hidden="true" />}
            </div>
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-500">
              <EyeOff className="size-4" aria-hidden="true" />
              What stays private
            </p>
            <ul className="mt-2 space-y-2">
              {[
                ["Name", "w-[62%]"],
                ["NIC number", "w-[48%]"],
                ["The letter itself", "w-[76%]"],
              ].map(([label, width], i) => (
                <li key={label} className="vp-hidden-row vf-row flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2" style={{ "--i": 14 + i } as React.CSSProperties}>
                  <Lock className="vp-lock size-4 shrink-0 text-[#0f3d8a]" aria-hidden="true" />
                  <span className="w-28 shrink-0 text-sm text-slate-600">{label}</span>
                  <span className={`vp-redact h-4 ${width}`} aria-label="hidden" role="img" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="vf-row mt-7 flex flex-wrap items-center gap-3" style={{ "--i": 18 } as React.CSSProperties}>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-full bg-[#0f3d8a] px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#0f3d8a]/90 hover:shadow-[0_8px_24px_rgba(15,61,138,0.35)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb] focus-visible:ring-offset-2 active:scale-[0.98]"
        >
          <RotateCcw className="size-4" />
          Ask another question
        </button>
        <Link href="/verify" className="text-sm text-slate-500 underline-offset-2 hover:text-[#0f3d8a] hover:underline">
          Verify a letter PDF instead
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The page                                                            */
/* ------------------------------------------------------------------ */

export default function PrivateVerifyPortal() {
  const [claim, setClaim] = useState<Claim>("employment");
  const [minDays, setMinDays] = useState("365");
  const [position, setPosition] = useState("");
  const [posHash, setPosHash] = useState<string | null>(null);
  const [request, setRequest] = useState<VerifyRequest | null>(null);
  const [receipt, setReceipt] = useState<ChainReceipt | null>(null);
  const [issuer, setIssuer] = useState<IssuerInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [pingKey, setPingKey] = useState(0);
  const [lastChecked, setLastChecked] = useState<number | null>(null);
  const stopped = useRef(false);
  const now = useNow(1000);

  const proveLink = request && typeof window !== "undefined" ? `${window.location.origin}/prove/${request.id}` : "";

  // Reopen an existing request from /verify-private?id=...
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) return;
    fetch(`/api/midnight/verify-requests?id=${encodeURIComponent(id)}`)
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error ?? "Request not found.");
        setRequest(j.request as VerifyRequest);
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  // Show the position being protected: it is hashed here, in the browser
  useEffect(() => {
    if (!position.trim()) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const h = toHex(await hashPosition(position));
        if (!cancelled) setPosHash(h);
      } catch {
        /* the chip is only decoration; the real hash is made on submit */
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [position]);

  const check = useCallback(async (req: VerifyRequest) => {
    setChecking(true);
    setPingKey((k) => k + 1); // radar pulse: a real check just started
    try {
      const r = await readReceipt(req.nonce);
      if (!r) return false;
      setReceipt(r);
      const res = await fetch(`/api/midnight/issuers-info?issuerId=${r.issuerId}`);
      setIssuer((await res.json().catch(() => ({ found: false }))) as IssuerInfo);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      setChecking(false);
      setLastChecked(Date.now());
    }
  }, []);

  // Look for the employee's proof every few seconds.
  useEffect(() => {
    if (!request || receipt) return;
    stopped.current = false;
    const timer = setInterval(async () => {
      if (stopped.current) return;
      if (await check(request)) clearInterval(timer);
    }, 8000);
    return () => {
      stopped.current = true;
      clearInterval(timer);
    };
  }, [request, receipt, check]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setReceipt(null);
    setIssuer(null);
    try {
      const body: Record<string, unknown> = { claim };
      if (claim === "tenure") body.minDays = Number(minDays);
      if (claim === "position") {
        if (!position.trim()) throw new Error("Type the position you want to check.");
        body.positionHash = toHex(await hashPosition(position));
      }
      const res = await fetch("/api/midnight/verify-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Could not create the request.");
      setRequest(json.request as VerifyRequest);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(proveLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  function startOver() {
    setRequest(null);
    setReceipt(null);
    setIssuer(null);
    setError("");
    setPingKey(0);
    setLastChecked(null);
    window.history.replaceState(null, "", "/verify-private");
  }

  // The proof must answer exactly what was asked.
  const answersRequest =
    request && receipt
      ? receipt.claim === CLAIM_NUMBER[request.claim] &&
        (request.claim !== "tenure" || receipt.minDays >= (request.min_days ?? 0)) &&
        (request.claim !== "position" || receipt.positionHash === (request.position_hash ?? "").toLowerCase())
      : false;

  const stage = !request ? 0 : !receipt ? 1 : 2;
  const days = Number(minDays);

  // Time left on the 24 hour link
  const expiresAt = request ? new Date(request.expires_at).getTime() : 0;
  const remaining = request && now ? expiresAt - now : DAY_MS;
  const remainingPct = Math.min(100, Math.max(0, (remaining / DAY_MS) * 100));
  const hoursLeft = Math.floor(Math.max(0, remaining) / 3600000);
  const minsLeft = Math.floor((Math.max(0, remaining) % 3600000) / 60000);

  return (
    <>
      <NightSky />

      <main className="flex-1 px-3 pb-16 pt-6 sm:px-6 sm:pt-10">
        <div className="vf-panel-in mx-auto w-full max-w-4xl rounded-[clamp(2rem,5vw,3.5rem)] bg-white p-5 shadow-[0_30px_120px_rgba(0,20,80,0.55)] sm:p-9">
          <header>
            <h1 className="text-[clamp(1.9rem,4.4vw,3.1rem)] font-bold leading-[1.05] tracking-[-0.03em] text-[#0f3d8a]">
              Private verification
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-slate-600 sm:text-base">
              Ask an employee to prove one fact about their service letter. You see only the answer, never their name, NIC
              or letter.
            </p>
          </header>

          <div className="mt-7">
            <Stepper current={stage} />
          </div>

          {error && (
            <p role="alert" className="vf-fade mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </p>
          )}

          <div className="mt-8">
            {/* ---------------- Stage 1: choose ---------------- */}
            {stage === 0 && (
              <form key="choose" onSubmit={handleCreate} className="vf-fade space-y-5">
                <fieldset>
                  <legend className="mb-3 text-lg font-semibold text-slate-900">What do you want to verify?</legend>
                  <div className="grid gap-3 md:grid-cols-3">
                    {CLAIMS.map((c) => {
                      const on = claim === c.value;
                      return (
                        <label
                          key={c.value}
                          data-on={on}
                          className={`vp-card flex cursor-pointer flex-col gap-3 rounded-3xl border p-4 transition-all duration-300 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#0088eb]/30 ${
                            on ? "-translate-y-1 border-transparent bg-sky-50 shadow-[0_14px_34px_rgba(15,61,138,0.16)]" : "border-slate-200 bg-white hover:border-[#0088eb]/50"
                          }`}
                        >
                          <input type="radio" name="claim" className="sr-only" checked={on} onChange={() => setClaim(c.value)} />
                          <span
                            className={`flex size-11 items-center justify-center rounded-2xl transition-colors duration-300 ${
                              on ? "bg-[#0f3d8a] text-white" : "bg-[#0f3d8a]/[0.07] text-[#0f3d8a]"
                            }`}
                          >
                            <c.icon className="size-5" />
                          </span>
                          <span>
                            <span className="block font-semibold text-slate-900">{c.title}</span>
                            <span className="mt-1 block text-sm leading-relaxed text-slate-600">{c.text}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                {/* tenure field */}
                <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${claim === "tenure" ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`} inert={claim !== "tenure"}>
                  <div className="min-h-0 overflow-hidden">
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <label htmlFor="minDays" className="text-sm font-medium text-slate-700">
                        Minimum days worked
                      </label>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <div className="flex items-center rounded-full border border-slate-200 bg-white">
                          <button
                            type="button"
                            aria-label="Fewer days"
                            onClick={() => setMinDays(String(Math.max(1, (Number.isFinite(days) ? days : 1) - 30)))}
                            className="rounded-full p-2.5 text-[#0f3d8a] hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb]"
                          >
                            <Minus className="size-4" />
                          </button>
                          <input
                            id="minDays"
                            type="number"
                            min={1}
                            max={20000}
                            value={minDays}
                            onChange={(e) => setMinDays(e.target.value)}
                            className="w-20 bg-transparent text-center text-lg font-semibold tabular-nums text-slate-900 focus:outline-none"
                          />
                          <button
                            type="button"
                            aria-label="More days"
                            onClick={() => setMinDays(String(Math.min(20000, (Number.isFinite(days) ? days : 0) + 30)))}
                            className="rounded-full p-2.5 text-[#0f3d8a] hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb]"
                          >
                            <Plus className="size-4" />
                          </button>
                        </div>
                        <span className="text-sm text-slate-500">{tenureLabel(days)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* position field */}
                <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${claim === "position" ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`} inert={claim !== "position"}>
                  <div className="min-h-0 overflow-hidden">
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <label htmlFor="position" className="text-sm font-medium text-slate-700">
                        Position
                      </label>
                      <input
                        id="position"
                        value={position}
                        onChange={(e) => setPosition(e.target.value)}
                        placeholder="e.g. Production Supervisor"
                        className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-[#0088eb] focus:outline-none focus:ring-4 focus:ring-[#0088eb]/15"
                      />
                      {position.trim() && posHash && (
                        <div className="vf-fade mt-3 flex items-start gap-2 rounded-xl bg-slate-900 px-3 py-2.5 text-sky-100">
                          <Lock className="mt-0.5 size-4 shrink-0 text-sky-300" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-sky-300">Only this fingerprint is sent, not the words</p>
                            <ScrambleHash key={posHash} value={posHash} className="mt-1 block break-all font-mono text-[11px] leading-relaxed" />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0f3d8a] px-6 py-3 text-sm font-medium text-white transition-all hover:bg-[#0f3d8a]/90 hover:shadow-[0_8px_24px_rgba(15,61,138,0.35)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb] focus-visible:ring-offset-2 active:scale-[0.98] disabled:opacity-70"
                >
                  {busy && <InlineSpinner className="size-4" />}
                  {busy ? "Creating..." : "Create request"}
                </button>
              </form>
            )}

            {/* ---------------- Stage 2: send + wait ---------------- */}
            {stage === 1 && request && (
              <div key="send" className="vp-ticket grid gap-8 md:grid-cols-[minmax(0,1fr)_16rem]">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-slate-900">Send this link to the employee</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Claim: <strong>{describe(request)}</strong>. The link works once and expires in 24 hours.
                  </p>

                  <div className="mt-4 flex items-start gap-4 rounded-3xl border border-dashed border-[#0f3d8a]/30 bg-sky-50/60 p-4">
                    <QrCode text={proveLink} />
                    <div className="min-w-0 flex-1">
                      <p className="break-all rounded-xl bg-white px-3 py-2 font-mono text-xs text-slate-700 shadow-sm">{proveLink}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void copyLink()}
                          className={`relative inline-flex items-center gap-2 overflow-hidden rounded-full border px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb] ${
                            copied ? "border-emerald-500 bg-emerald-500 text-white" : "border-[#0f3d8a]/25 bg-white text-[#0f3d8a] hover:bg-[#0f3d8a]/5"
                          }`}
                        >
                          {copied ? <Check className="vf-check-pop size-4" strokeWidth={3} /> : <Copy className="size-4" />}
                          {copied ? "Copied" : "Copy link"}
                        </button>
                        <button
                          type="button"
                          disabled={checking}
                          onClick={() => void check(request)}
                          className="inline-flex items-center gap-2 rounded-full border border-[#0f3d8a]/25 bg-white px-4 py-2 text-sm font-medium text-[#0f3d8a] transition-colors hover:bg-[#0f3d8a]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb] disabled:opacity-60"
                        >
                          <RefreshCw className={`size-4 ${checking ? "animate-spin" : ""}`} />
                          {checking ? "Checking..." : "Check now"}
                        </button>
                      </div>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-500">
                    Bookmark <span className="font-mono">/verify-private?id={request.id}</span> to come back later.
                  </p>
                </div>

                <div className="flex flex-col items-center text-center">
                  <Radar pingKey={pingKey} checking={checking} />
                  <p className="mt-3 text-sm font-semibold text-slate-800">Waiting for the employee&apos;s proof</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Looking on Midnight every few seconds. <LastChecked at={lastChecked} />
                  </p>
                  <div className="mt-5 flex items-center gap-3">
                    <ProgressRadial value={remainingPct} size={56} strokeWidth={5} startAngle={-90} endAngle={270} gradient={["#0088eb", "#0f3d8a"]} trackClassName="text-[#0f3d8a]/10">
                      <span className="text-[10px] font-semibold tabular-nums text-[#0f3d8a]">{Math.round(remainingPct)}%</span>
                    </ProgressRadial>
                    <p className="text-left text-xs text-slate-500">
                      {remaining <= 0 ? "Link expired" : `${hoursLeft}h ${minsLeft}m left on this link`}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* ---------------- Stage 3: result ---------------- */}
            {stage === 2 && request && (
              <ResultStage key="result" request={request} issuer={issuer} answersRequest={answersRequest} onReset={startOver} />
            )}
          </div>

          {stage < 2 && (
            <div className="mt-8">
              <JudgeSampleFile
                title="Sample credential file for judges"
                description="Create a request above, open the link it gives you, and upload this credential file there to answer the claim."
                href="/judges/robin-credential-Nethsara-Gunathilaka-8dee3ca2.json"
                fileName="robin-credential-Nethsara-Gunathilaka-8dee3ca2.json"
                buttonLabel="Download sample credential (JSON)"
              />
            </div>
          )}
        </div>

        <PoweredByMidnight />
      </main>
    </>
  );
}
