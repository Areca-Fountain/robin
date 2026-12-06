"use client";

// Employee page (public, opened from the verifier's link: /prove/<id>).
// The employee loads their own credential file. The proof is made in the browser and
// only the answer goes on-chain. The Midnight logic is unchanged from the original
// page; this file adds the design and the motion.

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Briefcase,
  CalendarClock,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileJson,
  Link2Off,
  Lock,
  ShieldCheck,
  UploadCloud,
  UserCheck,
  X,
} from "lucide-react";
import { ProgressRadial } from "@/components/ui/progress";
import { connectLaceMidnight } from "@/lib/midnight/lace-connector";
import { MIDNIGHT_CONTRACT_ADDRESS } from "@/lib/midnight/config";
import { parseCredential, type CredentialPackage } from "@/lib/midnight/credential";
import { InlineSpinner } from "@/components/loaders";
import NightSky from "./NightSky";
import ScrambleHash from "./ScrambleHash";
import { Padlock, PoweredByMidnight, useNow } from "./PrivateParts";
import { PrivateRow, ProofEngine, ProveStepper, SuccessBurst, TiltCard } from "./ProveParts";

type Claim = "employment" | "tenure" | "position";

interface VerifyRequest {
  id: string;
  nonce: string;
  claim: Claim;
  min_days: number | null;
  position_hash: string | null;
  expires_at: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const CLAIM_META = {
  employment: { icon: Briefcase, title: "You worked at a company" },
  tenure: { icon: CalendarClock, title: "You worked for a minimum time" },
  position: { icon: UserCheck, title: "You held a specific position" },
} as const;

function errText(e: unknown): string {
  if (!(e instanceof Error)) return String(e);
  const cause = (e as Error & { cause?: unknown }).cause;
  return cause instanceof Error ? `${e.message} (${cause.message})` : e.message;
}

function describe(req: VerifyRequest) {
  if (req.claim === "employment") return "that you worked at a registered company";
  if (req.claim === "tenure") return `that you worked for at least ${req.min_days} days`;
  return "that you held the exact position the verifier named";
}

/** Throws a friendly error when the file cannot answer the request. Returns the line to show as a tick. */
function validateCredential(cred: CredentialPackage, request: VerifyRequest): string {
  if (MIDNIGHT_CONTRACT_ADDRESS && cred.contractAddress.toLowerCase() !== MIDNIGHT_CONTRACT_ADDRESS.toLowerCase()) {
    throw new Error("This credential belongs to a different Robin contract.");
  }
  // Check the claim locally first, so a wallet approval is never wasted.
  if (request.claim === "position") {
    if (cred.attributes.positionHash !== request.position_hash) {
      throw new Error("Your letter's position does not match the position the verifier asked about.");
    }
    return "Your position matches the one requested";
  }
  if (request.claim === "tenure") {
    const days = cred.attributes.endDay - cred.attributes.startDay;
    if (days < (request.min_days ?? 0)) {
      throw new Error(`Your letter shows ${days} days, which is less than the ${request.min_days} requested.`);
    }
    return `Your letter shows ${days} days (${request.min_days} needed)`;
  }
  return `Your letter confirms you worked at ${cred.companyName}`;
}

/* ------------------------------------------------------------------ */
/* Request card (what is being asked)                                  */
/* ------------------------------------------------------------------ */

function RequestCard({ request, remaining, remainingPct }: { request: VerifyRequest; remaining: number; remainingPct: number }) {
  const meta = CLAIM_META[request.claim];
  const hoursLeft = Math.floor(Math.max(0, remaining) / 3600000);
  const minsLeft = Math.floor((Math.max(0, remaining) % 3600000) / 60000);

  return (
    <div className="vf-fade relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#0f3d8a] to-[#0a2a63] p-5 text-sky-50 sm:p-6">
      <span className="pv-aurora" aria-hidden="true" />
      <div className="relative flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-sky-200 ring-1 ring-white/15">
          <meta.icon className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">A verifier is asking</p>
          <h2 className="mt-1 text-lg font-semibold leading-snug text-white sm:text-xl">Can you confirm {describe(request)}?</h2>
          {request.claim === "position" && request.position_hash && (
            <div className="mt-3 rounded-xl bg-black/25 px-3 py-2">
              <p className="text-[11px] font-semibold text-sky-300">The position is shown as a fingerprint</p>
              <ScrambleHash value={request.position_hash} className="mt-0.5 block break-all font-mono text-[11px] leading-relaxed text-sky-100/90" />
            </div>
          )}
        </div>
        <div className="hidden shrink-0 flex-col items-center gap-1 sm:flex">
          <ProgressRadial value={remainingPct} size={56} strokeWidth={5} startAngle={-90} endAngle={270} gradient={["#38bdf8", "#0088eb"]} trackClassName="text-white/15">
            <Clock className="size-4 text-sky-200" />
          </ProgressRadial>
          <p className="text-[11px] tabular-nums text-sky-200/80">{remaining <= 0 ? "Expired" : `${hoursLeft}h ${minsLeft}m left`}</p>
        </div>
      </div>
      <p className="relative mt-4 flex items-center gap-2 text-sm text-sky-100/90 sm:hidden">
        <Clock className="size-4" aria-hidden="true" />
        {remaining <= 0 ? "This link has expired" : `${hoursLeft}h ${minsLeft}m left on this link`}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The page                                                            */
/* ------------------------------------------------------------------ */

export default function EmployeeProofPortal() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const [request, setRequest] = useState<VerifyRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ kind: "expired" | "missing"; text: string } | null>(null);
  const [credential, setCredential] = useState<CredentialPackage | null>(null);
  const [fileName, setFileName] = useState("");
  const [matchLine, setMatchLine] = useState("");
  const [reveal, setReveal] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [phase, setPhase] = useState<"idle" | "wallet" | "proving">("idle");
  const [error, setError] = useState("");
  const [errorKey, setErrorKey] = useState(0);
  const [txId, setTxId] = useState("");
  const [copied, setCopied] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const now = useNow(1000);

  const busy = phase !== "idle";

  const fail = useCallback((msg: string) => {
    setError(msg);
    setErrorKey((k) => k + 1); // re-triggers the shake
  }, []);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/midnight/verify-requests?id=${encodeURIComponent(id)}`)
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
          const err = new Error(j.error ?? "Request not found.") as Error & { status?: number };
          err.status = r.status;
          throw err;
        }
        setRequest(j.request as VerifyRequest);
      })
      .catch((e: Error & { status?: number }) => setLoadError({ kind: e.status === 410 ? "expired" : "missing", text: errText(e) }))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleFile(file?: File | null) {
    setError("");
    setCredential(null);
    setMatchLine("");
    setReveal(false);
    if (!file || !request) return;
    setFileName(file.name);
    try {
      const cred = parseCredential(await file.text());
      setMatchLine(validateCredential(cred, request));
      setCredential(cred);
    } catch (e) {
      fail(errText(e));
      if (inputRef.current) inputRef.current.value = "";
      setFileName("");
    }
  }

  function clearFile() {
    setCredential(null);
    setFileName("");
    setMatchLine("");
    setError("");
    setReveal(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleProve() {
    if (!request || !credential) return;
    setError("");
    setPhase("wallet");
    try {
      const wallet = await connectLaceMidnight();
      setPhase("proving");
      const { callProveClaim } = await import("@/lib/midnight/contract-api");
      const claim =
        request.claim === "employment"
          ? ({ type: "employment" } as const)
          : request.claim === "tenure"
            ? ({ type: "tenure", minDays: request.min_days ?? 0 } as const)
            : ({ type: "position", positionHashHex: request.position_hash ?? "" } as const);
      const tx = await callProveClaim(wallet, credential, request.nonce, claim);
      setTxId(tx);
    } catch (e) {
      const msg = errText(e);
      fail(
        msg.includes("already answered")
          ? "This request was already answered. Your proof may already be published: ask the verifier to check their page. If not, ask for a new link."
          : msg
      );
      console.error(e);
    } finally {
      setPhase("idle");
    }
  }

  async function copyTx() {
    try {
      await navigator.clipboard.writeText(txId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  // Time left on the 24 hour link
  const expiresAt = request ? new Date(request.expires_at).getTime() : 0;
  const remaining = request && now ? expiresAt - now : DAY_MS;
  const remainingPct = Math.min(100, Math.max(0, (remaining / DAY_MS) * 100));
  const expired = !!request && !!now && remaining <= 0 && !txId;

  const stage: 0 | 1 | 2 | 3 = txId ? 3 : credential ? 2 : request ? 1 : 0;

  const details = useMemo(
    () =>
      credential
        ? [
            ["Employee", credential.display.employeeName],
            ["Company", credential.companyName],
            ["Position", credential.display.position],
            ["Period", `${credential.display.startDate} to ${credential.display.endDate}`],
          ]
        : [],
    [credential]
  );

  return (
    <>
      <NightSky />

      <main className="flex-1 px-3 pb-16 pt-6 sm:px-6 sm:pt-10">
        <div className="vf-panel-in mx-auto w-full max-w-3xl rounded-[clamp(2rem,5vw,3.5rem)] bg-white p-5 shadow-[0_30px_120px_rgba(0,20,80,0.55)] sm:p-9">
          <header>
            <p className="inline-flex items-center gap-2 rounded-full bg-[#0f3d8a]/[0.07] px-3 py-1 text-xs font-semibold text-[#0f3d8a]">
              <Lock className="size-3.5" aria-hidden="true" />
              Private proof
            </p>
            <h1 className="mt-3 text-[clamp(1.9rem,4.4vw,3.1rem)] font-bold leading-[1.05] tracking-[-0.03em] text-[#0f3d8a]">
              Prove one fact, keep the rest private
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-slate-600 sm:text-base">
              Your file never leaves this browser. Only the answer to the question below is published.
            </p>
          </header>

          <div className="mt-7">
            <ProveStepper current={stage} />
          </div>

          {error && (
            <p key={errorKey} role="alert" className="vf-fade pv-shake mt-6 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <X className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          <div className="mt-8">
            {/* ---------------- loading the request ---------------- */}
            {loading && (
              <div className="space-y-4" aria-busy="true" aria-label="Loading the request">
                <div className="pv-skel h-32" />
                <div className="pv-skel h-44" />
              </div>
            )}

            {/* ---------------- link problem ---------------- */}
            {!loading && loadError && (
              <div className="vf-fade flex flex-col items-center py-6 text-center">
                <span className="vf-bob flex size-20 items-center justify-center rounded-full bg-red-50 text-red-500">
                  {loadError.kind === "expired" ? <Clock className="size-9" /> : <Link2Off className="size-9" />}
                </span>
                <h2 className="mt-5 text-xl font-semibold text-slate-900">{loadError.kind === "expired" ? "This link has expired" : "We can't find this request"}</h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
                  {loadError.text} Links work once and last 24 hours, so ask the verifier to send you a new one.
                </p>
                <Link
                  href="/"
                  className="mt-6 rounded-full border border-[#0f3d8a]/25 px-5 py-2.5 text-sm font-medium text-[#0f3d8a] transition-colors hover:bg-[#0f3d8a]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb]"
                >
                  Back to Robin
                </Link>
              </div>
            )}

            {/* ---------------- the request ---------------- */}
            {!loading && request && !txId && (
              <div className="space-y-6">
                <RequestCard request={request} remaining={remaining} remainingPct={remainingPct} />

                {/* ---- busy: proof engine ---- */}
                {busy && <ProofEngine phase={phase === "proving" ? "proving" : "wallet"} />}

                {/* ---- step: add the letter ---- */}
                {!busy && !credential && (
                  <div key="drop" className="vf-fade">
                    <h3 className="text-lg font-semibold text-slate-900">Add your credential file</h3>
                    <p className="mt-1 text-sm text-slate-600">
                      It is called <span className="font-mono text-[13px]">robin-credential-….json</span> and your company gave it to you when your letter was issued.
                    </p>
                    <label
                      data-over={dragOver}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOver(false);
                        void handleFile(e.dataTransfer.files?.[0]);
                      }}
                      className="pv-drop mt-4 flex cursor-pointer flex-col items-center px-6 py-10 text-center has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#0088eb]/30"
                    >
                      <input
                        ref={inputRef}
                        id="cred"
                        type="file"
                        accept="application/json,.json"
                        className="sr-only"
                        disabled={expired}
                        onChange={(e) => void handleFile(e.target.files?.[0])}
                      />
                      <span className="relative grid size-20 place-items-center">
                        <span className="pv-ring absolute inset-0 rounded-full border border-[#0088eb]/50" aria-hidden="true" />
                        <span className="pv-ring absolute inset-0 rounded-full border border-[#0088eb]/50" aria-hidden="true" />
                        <span className="pv-float relative grid size-16 place-items-center rounded-2xl bg-[#0f3d8a] text-white shadow-[0_12px_30px_rgba(15,61,138,0.35)]">
                          <UploadCloud className="size-8" />
                        </span>
                      </span>
                      <span className="mt-5 text-base font-semibold text-slate-900">{dragOver ? "Drop it here" : "Drag your file here, or tap to choose"}</span>
                      <span className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                        <Lock className="size-3.5" aria-hidden="true" />
                        Read on this device only. Nothing is uploaded.
                      </span>
                    </label>
                  </div>
                )}

                {/* ---- step: confirm and prove ---- */}
                {!busy && credential && (
                  <div key="ready" className="space-y-6">
                    <TiltCard className="rounded-3xl">
                      <div className="pv-insert relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-white to-sky-50 p-5 shadow-[0_14px_40px_rgba(15,61,138,0.12)] sm:p-6">
                        <span className="pv-scan" aria-hidden="true" />
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-800">
                            <FileJson className="size-4 shrink-0 text-[#0f3d8a]" aria-hidden="true" />
                            <span className="truncate">{fileName}</span>
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setReveal((r) => !r)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#0f3d8a]/20 bg-white px-3 py-1.5 text-xs font-medium text-[#0f3d8a] transition-colors hover:bg-[#0f3d8a]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb]"
                            >
                              {reveal ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                              {reveal ? "Hide details" : "Show details"}
                            </button>
                            <button
                              type="button"
                              onClick={clearFile}
                              className="rounded-full px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb]"
                            >
                              Use another file
                            </button>
                          </div>
                        </div>

                        <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                          {details.map(([label, value], i) => (
                            <div key={label} className="vf-row min-w-0" style={{ "--i": i + 1 } as CSSProperties}>
                              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
                              <dd data-show={reveal} className="pv-blur mt-0.5 truncate text-[15px] font-medium text-slate-900">
                                {value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                        <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
                          <Lock className="size-3.5" aria-hidden="true" />
                          Shown only to you. It is not sent to the verifier.
                        </p>
                      </div>
                    </TiltCard>

                    {/* local checks */}
                    <ul className="space-y-2.5">
                      {[
                        "File read and understood on this device",
                        "It belongs to this Robin contract",
                        matchLine,
                      ].map((line, i) => (
                        <li key={line} className="vp-tick flex items-start gap-2.5 text-sm text-slate-700" style={{ animationDelay: `${0.5 + i * 0.28}s` }}>
                          <span className="pv-check mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white" style={{ "--d": `${0.5 + i * 0.28}s` } as CSSProperties}>
                            <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M5 12.5l4.5 4.5L19 7.5" />
                            </svg>
                          </span>
                          {line}
                        </li>
                      ))}
                    </ul>

                    <div className="vf-row flex flex-wrap items-center gap-4" style={{ "--i": 7 } as CSSProperties}>
                      <button
                        type="button"
                        onClick={() => void handleProve()}
                        disabled={expired}
                        className="pv-cta inline-flex items-center gap-2 rounded-full bg-[#0f3d8a] px-7 py-3.5 text-sm font-semibold text-white transition-all hover:bg-[#0f3d8a]/90 hover:shadow-[0_10px_28px_rgba(15,61,138,0.4)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb] focus-visible:ring-offset-2 active:scale-[0.98] disabled:opacity-60"
                      >
                        <ShieldCheck className="size-4" />
                        Prove and publish
                      </button>
                      <p className="max-w-xs text-xs leading-relaxed text-slate-500">Your Lace wallet will ask you to approve once. Proving can take a minute.</p>
                    </div>
                  </div>
                )}

                {expired && (
                  <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    This link has just expired. Ask the verifier for a new one.
                  </p>
                )}

                {/* ---- why this is safe ---- */}
                {!busy && (
                  <div className="rounded-2xl border border-slate-200">
                    <button
                      type="button"
                      aria-expanded={showWhy}
                      onClick={() => setShowWhy((v) => !v)}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb]"
                    >
                      What does the verifier see?
                      <ChevronDown className={`size-4 shrink-0 text-slate-400 transition-transform duration-300 ${showWhy ? "rotate-180" : ""}`} />
                    </button>
                    <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${showWhy ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`} inert={!showWhy}>
                      <div className="min-h-0 overflow-hidden">
                        <div className="space-y-4 px-4 pb-4">
                          <p className="text-sm leading-relaxed text-slate-600">
                            The verifier sees one answer: <strong>{describe(request)}</strong>. They also see which company issued the letter.
                          </p>
                          <ul className="space-y-2">
                            <PrivateRow label="Your name" width="w-[62%]" i={1} />
                            <PrivateRow label="Your NIC number" width="w-[48%]" i={2} />
                            <PrivateRow label="The letter itself" width="w-[76%]" i={3} />
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ---------------- done ---------------- */}
            {!loading && request && txId && (
              <div role="status" aria-live="polite" className="flex flex-col items-center text-center">
                <div className="relative grid size-40 place-items-center">
                  <SuccessBurst />
                  <Padlock opens />
                </div>
                <h2 className="pv-rise mt-2 text-2xl font-bold tracking-tight text-emerald-700 sm:text-3xl" style={{ "--d": "0.5s" } as CSSProperties}>
                  Proof published
                </h2>
                <p className="pv-rise mt-2 max-w-md text-[15px] leading-relaxed text-slate-600" style={{ "--d": "0.65s" } as CSSProperties}>
                  The verifier can now see that you proved {describe(request)}. Nothing else was shared. You can close this page.
                </p>

                <div className="pv-rise mt-6 w-full max-w-md rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left" style={{ "--d": "0.8s" } as CSSProperties}>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Transaction</p>
                  <p className="mt-1 break-all font-mono text-xs text-slate-700">{txId}</p>
                  <button
                    type="button"
                    onClick={() => void copyTx()}
                    className={`mt-3 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb] ${
                      copied ? "border-emerald-500 bg-emerald-500 text-white" : "border-[#0f3d8a]/25 bg-white text-[#0f3d8a] hover:bg-[#0f3d8a]/5"
                    }`}
                  >
                    {copied ? <Check className="vf-check-pop size-3.5" strokeWidth={3} /> : <Copy className="size-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>

                <ul className="pv-rise mt-6 w-full max-w-md space-y-2 text-left" style={{ "--d": "0.95s" } as CSSProperties}>
                  <PrivateRow label="Your name" width="w-[62%]" i={14} />
                  <PrivateRow label="Your NIC number" width="w-[48%]" i={15} />
                  <PrivateRow label="The letter itself" width="w-[76%]" i={16} />
                </ul>
              </div>
            )}
          </div>
        </div>

        <PoweredByMidnight />
      </main>
    </>
  );
}
