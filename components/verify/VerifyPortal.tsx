"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Check, FileText, FileUp, Fingerprint, Lock, RotateCcw, ScanSearch, ShieldCheck, Upload } from "lucide-react";
import HeroNight from "@/components/home/hero/HeroNight";
import JudgeSampleFile from "@/components/JudgeSampleFile";
import { ProgressRadial } from "@/components/ui/progress";
import { sha256Hex } from "@/lib/hash";
import type { VerifyResponse } from "@/components/VerifyResult";
import PdfCanvas, { type PreviewState } from "./PdfCanvas";
import ResultView, { STATUS_THEME } from "./ResultView";
import ScrambleHash from "./ScrambleHash";
import { InlineSpinner } from "@/components/loaders";

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

const MAX_BYTES = 15 * 1024 * 1024;
/** Local files load in a blink. These minimums keep each stage visible long enough to read. */
const UPLOAD_MIN_MS = 1700;
const SCAN_MIN_MS = 4200;

const BRAND_GRADIENT = ["#0088eb", "#0f3d8a"] as const;

type Phase = "idle" | "uploading" | "scanning" | "result" | "error";

const SCAN_STEPS = [
  { label: "Reading the document", at: 0 },
  { label: "Creating its digital fingerprint", at: 16 },
  { label: "Finding the issued record", at: 40 },
  { label: "Checking the Cardano blockchain", at: 62 },
  { label: "Confirming issuer and registry", at: 80 },
] as const;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, Math.max(0, ms)));

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readFile(file: File, onProgress: (fraction: number) => void): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress(e.loaded / e.total);
    };
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the file"));
    reader.readAsArrayBuffer(file);
  });
}

/* ------------------------------------------------------------------ */
/* Scan overlay: sits on top of the PDF while it is being checked      */
/* ------------------------------------------------------------------ */

const REGIONS = [
  { top: "9%", left: "12%", width: "52%", height: "6%", d: "0s" },
  { top: "22%", left: "12%", width: "76%", height: "4.5%", d: "0.45s" },
  { top: "31%", left: "12%", width: "68%", height: "4.5%", d: "0.9s" },
  { top: "40%", left: "12%", width: "74%", height: "4.5%", d: "1.35s" },
  { top: "49%", left: "12%", width: "58%", height: "4.5%", d: "1.8s" },
  { top: "74%", left: "12%", width: "34%", height: "8%", d: "2.25s" },
] as const;

function ScanOverlay({ pct }: { pct: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
      <div className="vf-grid absolute inset-0" />
      {REGIONS.map((r, i) => (
        <span key={i} className="vf-region" style={{ top: r.top, left: r.left, width: r.width, height: r.height, "--d": r.d } as React.CSSProperties} />
      ))}
      <div className="vf-beam" />
      {(["left-3 top-3 border-l-2 border-t-2 rounded-tl-lg", "right-3 top-3 border-r-2 border-t-2 rounded-tr-lg", "left-3 bottom-3 border-l-2 border-b-2 rounded-bl-lg", "right-3 bottom-3 border-r-2 border-b-2 rounded-br-lg"] as const).map((c) => (
        <span key={c} className={`vf-bracket absolute size-6 border-[#0088eb] ${c}`} />
      ))}
      <div className="absolute inset-x-0 bottom-4 flex justify-center">
        <span className="rounded-full bg-[#0f3d8a]/90 px-3.5 py-1.5 text-xs font-medium tabular-nums text-white shadow-lg backdrop-blur">
          Scanning {Math.round(pct)}%
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The portal                                                          */
/* ------------------------------------------------------------------ */

export default function VerifyPortal() {
  const inputRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0);
  const previewRef = useRef<PreviewState>("idle");

  const [phase, setPhase] = useState<Phase>("idle");
  const [dragging, setDragging] = useState(false);
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number } | null>(null);
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  const [preview, setPreview] = useState<PreviewState>("idle");
  const [uploadPct, setUploadPct] = useState(0);
  const [scanPct, setScanPct] = useState(0);
  const [hash, setHash] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryFile, setRetryFile] = useState<File | null>(null);

  const busy = phase === "uploading" || phase === "scanning";

  const onPreviewState = useCallback((s: PreviewState) => {
    previewRef.current = s;
    setPreview(s);
  }, []);

  const reset = useCallback(() => {
    runId.current += 1;
    previewRef.current = "idle";
    setRetryFile(null);
    setPhase("idle");
    setFileInfo(null);
    setBuffer(null);
    setPreview("idle");
    setUploadPct(0);
    setScanPct(0);
    setHash(null);
    setResult(null);
    setError(null);
  }, []);

  const handleFile = useCallback(async (file: File) => {
    const id = ++runId.current;
    const live = () => runId.current === id;

    // Start from a clean slate, but remember which file this is for "Try again"
    previewRef.current = "idle";
    setRetryFile(file);
    setError(null);
    setResult(null);
    setHash(null);
    setBuffer(null);
    setPreview("idle");
    setUploadPct(0);
    setScanPct(0);

    const looksLikePdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (!looksLikePdf) {
      setFileInfo(null);
      setPhase("idle");
      setError("That file is not a PDF. Please upload your service letter as a PDF.");
      return;
    }
    if (file.size === 0) {
      setFileInfo(null);
      setPhase("idle");
      setError("That file is empty. Please choose the PDF you received.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setFileInfo(null);
      setPhase("idle");
      setError(`That file is ${formatSize(file.size)}. Service letters should be under ${formatSize(MAX_BYTES)}.`);
      return;
    }

    setFileInfo({ name: file.name, size: file.size });
    setPhase("uploading");

    /* ---- 1. Upload: read the file, with a progress ring ---- */
    const t0 = performance.now();
    let real = 0;
    const ticker = setInterval(() => {
      const timed = Math.min(1, (performance.now() - t0) / UPLOAD_MIN_MS);
      const eased = 1 - Math.pow(1 - timed, 3);
      const shown = Math.min(real, eased) * 100;
      setUploadPct((p) => Math.max(p, Math.min(99, shown)));
    }, 40);

    let buf: ArrayBuffer;
    try {
      buf = await readFile(file, (f) => (real = f));
    } catch {
      clearInterval(ticker);
      if (!live()) return;
      setPhase("error");
      setError("We could not read that file. Please try again.");
      return;
    }
    real = 1;
    await sleep(UPLOAD_MIN_MS - (performance.now() - t0));
    clearInterval(ticker);
    if (!live()) return;
    setUploadPct(100);
    setBuffer(buf); // starts rendering the preview

    // wait (max 3s) for the preview, so the scan starts on a visible letter
    const waitStart = performance.now();
    while (previewRef.current === "idle" && performance.now() - waitStart < 3000) {
      await sleep(50);
      if (!live()) return;
    }
    await sleep(450);
    if (!live()) return;

    /* ---- 2. Scan: hash in the browser, ask the server, keep the animation playing ---- */
    setPhase("scanning");
    const s0 = performance.now();
    const scanTimer = setInterval(() => {
      const t = Math.min(1, (performance.now() - s0) / SCAN_MIN_MS);
      setScanPct(Math.min(92, t * 92));
    }, 50);

    const verifyP = (async () => {
      // The PDF is hashed in the browser. Only the hash is sent to the server.
      const fileHash = await sha256Hex(file);
      if (live()) setHash(fileHash);
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hash: fileHash }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Verification failed. Please try again.");
      return data as VerifyResponse;
    })();

    let outcome: VerifyResponse | Error;
    try {
      const [r] = await Promise.all([verifyP, sleep(SCAN_MIN_MS)]);
      outcome = r;
    } catch (e) {
      await sleep(SCAN_MIN_MS - (performance.now() - s0));
      outcome = e instanceof Error ? e : new Error("Something went wrong while checking the file.");
    }
    clearInterval(scanTimer);
    if (!live()) return;

    if (outcome instanceof Error) {
      setPhase("error");
      setError(outcome.message);
      return;
    }
    setScanPct(100);
    await sleep(600);
    if (!live()) return;
    setResult(outcome);
    setPhase("result");
  }, []);

  // Don't let a finished run keep timers alive after leaving the page
  useEffect(() => {
    return () => {
      runId.current += 1;
    };
  }, []);

  function onDrop(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    setDragging(false);
    if (busy) return;
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  function onZoneKey(e: KeyboardEvent<HTMLElement>) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      inputRef.current?.click();
    }
  }

  const theme = result ? STATUS_THEME[result.status] : null;
  const showUploadZone = phase === "idle";
  const stepState = (i: number) => {
    const at = SCAN_STEPS[i].at;
    const next = SCAN_STEPS[i + 1]?.at ?? 101;
    if (scanPct >= next || scanPct >= 100) return "done" as const;
    if (scanPct >= at) return "active" as const;
    return "todo" as const;
  };

  return (
    <>
      {/* Night sky, same as the home hero */}
      <div className="fixed inset-0 -z-10 bg-black" aria-hidden="true">
        <HeroNight />
      </div>

      <main className="flex-1 px-3 pb-16 pt-6 sm:px-6 sm:pt-10">
        <div className="vf-panel-in mx-auto grid w-full max-w-6xl gap-x-10 gap-y-6 rounded-[clamp(2rem,5vw,3.5rem)] bg-white p-4 shadow-[0_30px_120px_rgba(0,20,80,0.55)] sm:p-8 lg:grid-cols-[minmax(0,27rem)_1fr] lg:p-10">
          {/* ---------------- Title ---------------- */}
          <header className="lg:col-start-2 lg:row-start-1">
            <h1 className="text-[clamp(1.9rem,4.4vw,3.1rem)] font-bold leading-[1.05] tracking-[-0.03em] text-[#0f3d8a]">
              Robin Verification Portal
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-slate-600 sm:text-base">
              Drop in a service letter and we check it against the record on the Cardano blockchain. If one letter of it
              was changed, you will know.
            </p>
          </header>

          {/* ---------------- PDF card ---------------- */}
          <section aria-label="Service letter" className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <div
              className={`rounded-[2rem] bg-[#f1f4f9] p-4 transition-shadow duration-500 sm:p-5 ${
                phase === "result" && result?.status === "valid" ? "vf-card-glow" : ""
              }`}
            >
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!busy) setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`relative mx-auto aspect-[210/297] w-full overflow-hidden rounded-[1.5rem] border bg-white transition-all duration-300 ${
                  dragging
                    ? "border-[#0088eb] shadow-[0_0_0_4px_rgba(0,136,235,0.18)]"
                    : phase === "result" && theme
                      ? `${theme.ring} border-2`
                      : "border-slate-300/80"
                }`}
              >
                {/* The PDF itself */}
                {buffer && (
                  <PdfCanvas
                    data={buffer}
                    onState={onPreviewState}
                    className={`absolute inset-0 h-full w-full bg-white object-contain transition-opacity duration-700 ${
                      preview === "ready" ? "opacity-100" : "opacity-0"
                    }`}
                  />
                )}

                {/* Preview could not be drawn (still verifiable) */}
                {buffer && preview === "error" && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center">
                    <FileText className="size-14 text-[#0f3d8a]/70" strokeWidth={1.4} />
                    <p className="break-all text-sm font-semibold text-slate-700">{fileInfo?.name}</p>
                    <p className="text-xs text-slate-500">Preview not available for this PDF. It can still be verified.</p>
                  </div>
                )}

                {/* Idle: drop zone */}
                {showUploadZone && (
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Upload a service letter PDF"
                    onClick={() => inputRef.current?.click()}
                    onKeyDown={onZoneKey}
                    className="group absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-3 bg-[#f4f6fa] px-8 text-center transition-colors hover:bg-[#eef3fb] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0088eb]/40"
                  >
                    <span
                      className={`flex size-20 items-center justify-center rounded-3xl bg-white text-[#0f3d8a] shadow-[0_8px_30px_rgba(15,61,138,0.14)] transition-transform duration-300 group-hover:-translate-y-1 ${
                        dragging ? "vf-bob" : ""
                      }`}
                    >
                      <Upload className="size-9" strokeWidth={1.7} />
                    </span>
                    <span className="text-xl font-semibold text-[#0f3d8a]">{dragging ? "Release to upload" : "Upload PDF"}</span>
                    <span className="max-w-[16rem] text-sm text-slate-500">
                      Drag your service letter here, or click to choose it
                    </span>
                    <span className="mt-1 text-xs text-slate-400">PDF up to {formatSize(MAX_BYTES)}</span>
                  </div>
                )}

                {/* Uploading: progress ring */}
                {phase === "uploading" && (
                  <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-white/80 backdrop-blur-md">
                    <div className="vf-halo relative">
                      <ProgressRadial
                        value={uploadPct}
                        size={132}
                        startAngle={-90}
                        endAngle={180}
                        strokeWidth={9}
                        gradient={BRAND_GRADIENT}
                        trackClassName="text-[#0f3d8a]/10"
                        glow
                      >
                        <div className="text-center">
                          <div className="text-3xl font-bold tabular-nums text-[#0f3d8a]">{Math.round(uploadPct)}%</div>
                          <div className="text-[11px] font-medium text-slate-500">Uploading</div>
                        </div>
                      </ProgressRadial>
                    </div>
                    <p className="max-w-[15rem] truncate text-sm text-slate-600">{fileInfo?.name}</p>
                  </div>
                )}

                {/* Scanning */}
                {phase === "scanning" && <ScanOverlay pct={scanPct} />}

                {/* Result stamp */}
                {phase === "result" && result && theme && (
                  <>
                    <div className="vf-flash pointer-events-none absolute inset-0 z-30" style={{ background: theme.color }} aria-hidden="true" />
                    <div
                      className="vf-stamp pointer-events-none absolute left-1/2 top-1/2 z-30 whitespace-nowrap rounded-xl border-[5px] px-5 py-2 text-[clamp(1.6rem,6.5vw,2.6rem)] font-extrabold tracking-[0.06em]"
                      style={{ color: theme.color, borderColor: theme.color, background: "rgba(255,255,255,0.88)" }}
                      aria-hidden="true"
                    >
                      {theme.stamp}
                    </div>
                  </>
                )}
              </div>

              {/* File chip under the card */}
              {fileInfo && phase !== "idle" && (
                <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white px-4 py-2.5 text-sm shadow-sm">
                  <FileText className="size-5 shrink-0 text-[#0f3d8a]" />
                  <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{fileInfo.name}</span>
                  <span className="shrink-0 text-xs text-slate-500">{formatSize(fileInfo.size)}</span>
                </div>
              )}
            </div>

            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = ""; // allow picking the same file again
              }}
            />
          </section>

          {/* ---------------- Right side ---------------- */}
          <div className="min-w-0 lg:col-start-2 lg:row-start-2">
            {/* error banner for rejected files */}
            {error && phase === "idle" && (
              <p className="vf-row mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert" style={{ "--i": 0 } as React.CSSProperties}>
                {error}
              </p>
            )}

            {phase === "idle" && (
              <div key="idle">
                <ol className="space-y-5">
                  {[
                    { icon: FileUp, title: "Upload the PDF", text: "Choose the service letter you received. We show it right here so you know it is the right one." },
                    { icon: ScanSearch, title: "We scan it", text: "Your browser creates a unique fingerprint of the file. We look for the same fingerprint on Cardano." },
                    { icon: ShieldCheck, title: "See the result", text: "Verified, revoked or changed, with who issued it and when. No guessing." },
                  ].map((s, i) => (
                    <li key={s.title} className="vf-row flex gap-4" style={{ "--i": i + 1 } as React.CSSProperties}>
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#0f3d8a]/[0.07] text-[#0f3d8a]">
                        <s.icon className="size-5" />
                      </span>
                      <div>
                        <h2 className="font-semibold text-slate-900">{s.title}</h2>
                        <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{s.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="vf-row mt-7 flex items-start gap-3 rounded-2xl bg-[#0f3d8a] p-4 text-sky-50" style={{ "--i": 5 } as React.CSSProperties}>
                  <Lock className="mt-0.5 size-5 shrink-0 text-sky-300" />
                  <p className="text-sm leading-relaxed">
                    <span className="font-semibold text-white">Your letter stays on your device.</span> Only its fingerprint
                    (a 64-character code) is sent to Robin. Nobody can read the letter from it.
                  </p>
                </div>

                <div className="vf-row mt-5" style={{ "--i": 6 } as React.CSSProperties}>
                  <JudgeSampleFile
                    title="Sample service letter for judges"
                    description="Download this PDF, then upload it here to see the blockchain verification in action."
                    href="/judges/service-letter-nethsara-gunathilaka.pdf"
                    fileName="service-letter-nethsara-gunathilaka.pdf"
                    buttonLabel="Download sample letter (PDF)"
                  />
                </div>

                <p className="vf-row mt-6 text-sm text-slate-500" style={{ "--i": 7 } as React.CSSProperties}>
                  Need to confirm one fact without seeing the whole letter?{" "}
                  <a href="/verify-private" className="font-medium text-[#0f3d8a] underline underline-offset-2">
                    Verify privately
                  </a>
                </p>
              </div>
            )}

            {phase === "uploading" && (
              <div className="vf-fade">
                <h2 className="text-xl font-semibold text-slate-900">
                  Uploading your letter<span className="vf-dots" aria-hidden="true" />
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                  Reading the file in your browser. It is not being sent anywhere.
                </p>
              </div>
            )}

            {phase === "scanning" && (
              <div className="vf-fade">
                <h2 className="text-xl font-semibold text-slate-900">
                  Scanning your letter<span className="vf-dots" aria-hidden="true" />
                </h2>
                <ul className="mt-5 space-y-3.5">
                  {SCAN_STEPS.map((s, i) => {
                    const st = stepState(i);
                    return (
                      <li key={s.label} className={`flex items-center gap-3 text-[15px] transition-colors duration-300 ${st === "todo" ? "text-slate-400" : "text-slate-800"}`}>
                        <span
                          className={`flex size-6 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${
                            st === "done" ? "bg-[#0088eb] text-white" : st === "active" ? "bg-[#0f3d8a]/10 text-[#0f3d8a]" : "bg-slate-100 text-slate-300"
                          }`}
                        >
                          {st === "done" ? <Check className="vf-check-pop size-3.5" strokeWidth={3} /> : st === "active" ? <InlineSpinner className="size-3.5" /> : <span className="size-1.5 rounded-full bg-current" />}
                        </span>
                        {s.label}
                      </li>
                    );
                  })}
                </ul>

                {hash && scanPct >= SCAN_STEPS[1].at + 4 && (
                  <div className="vf-fade mt-6 rounded-2xl bg-slate-900 p-4 text-sky-100">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-sky-300">
                      <Fingerprint className="size-4" />
                      Document fingerprint (SHA-256)
                    </div>
                    <ScrambleHash value={hash} className="block break-all font-mono text-[13px] leading-relaxed" />
                  </div>
                )}
              </div>
            )}

            {phase === "result" && result && <ResultView key="result" result={result} hash={hash} onReset={reset} />}

            {phase === "error" && (
              <div className="vf-fade" role="alert">
                <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
                  <h2 className="font-semibold text-red-900">We could not finish the check</h2>
                  <p className="mt-1 text-sm text-red-800">{error}</p>
                </div>
                <div className="mt-5 flex flex-wrap gap-3">
                  {retryFile && (
                    <button
                      type="button"
                      onClick={() => void handleFile(retryFile)}
                      className="inline-flex items-center gap-2 rounded-full bg-[#0f3d8a] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0f3d8a]/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb] focus-visible:ring-offset-2"
                    >
                      <RotateCcw className="size-4" />
                      Try again
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={reset}
                    className="rounded-full border border-[#0f3d8a]/25 px-5 py-2.5 text-sm font-medium text-[#0f3d8a] hover:bg-[#0f3d8a]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088eb]"
                  >
                    Choose another file
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
