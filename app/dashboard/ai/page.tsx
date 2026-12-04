"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { BrowserWallet } from "@meshsdk/core";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import { AiBulkSection } from "@/components/dashboard/AiBulkSection";
import type { ReadyFormat } from "@/components/dashboard/BulkIssueSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AI_FIELD,
  AiHero,
  ChainStepper,
  Field,
  LoadingCards,
  Notice,
  StepCard,
  SuccessBadge,
  Thinking,
  ToggleRow,
} from "@/components/dashboard/ai-ui";
import { sha256Hex } from "@/lib/hash";
import { generateLetterPdf } from "@/lib/letter-pdf";
import { formatDateOnly, renderTemplate, todayIso } from "@/lib/letter-format";
import { walletKey } from "@/lib/wallet-key";
import { fetchLetterheadBytes } from "@/lib/documents-client";
import { AI_MAX_LINE_CHARS, PERFORMANCE_LEVELS, isAiDesignation } from "@/lib/ai-eligibility";
import {
  confirmLetterOnServer,
  friendlyChainError,
  triggerDownload,
  type ConfirmPayload,
} from "@/lib/confirm-issue";

type Mode = "single" | "bulk";
type Step = "idle" | "pdf" | "sign" | "confirm" | "timeout" | "done";

interface Pending extends ConfirmPayload {
  fileName: string;
  blobUrl: string;
  verifyUrl: string;
}

const STEPS = [
  { key: "pdf", label: "Creating the PDF" },
  { key: "sign", label: "Approve in Lace" },
  { key: "confirm", label: "Waiting for Cardano confirmation" },
];

function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "employee";
}

export default function GenerateWithRobinAiPage() {
  const { me, authFetch, refresh } = useCompany();
  const walletRef = useRef<BrowserWallet | null>(null);

  const [mode, setMode] = useState<Mode>("single");

  const [formats, setFormats] = useState<ReadyFormat[]>([]);
  const [formatsLoading, setFormatsLoading] = useState(true);
  const [formatId, setFormatId] = useState("");
  const [selectedLetterheadId, setSelectedLetterheadId] = useState<string>("");

  const [connecting, setConnecting] = useState(false);
  const [walletAddress, setWalletAddress] = useState("");
  const [connectError, setConnectError] = useState("");

  const [employeeName, setEmployeeName] = useState("");
  const [nic, setNic] = useState("");
  const [position, setPosition] = useState("");
  const [startDate, setStartDate] = useState("");
  const [stillEmployed, setStillEmployed] = useState(false);
  const [endDate, setEndDate] = useState("");
  const [keyDuty, setKeyDuty] = useState("");
  const [performance, setPerformance] = useState("");

  const [aiLine, setAiLine] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generatedKey, setGeneratedKey] = useState("");

  const [step, setStep] = useState<Step>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const [issued, setIssued] = useState<Pending | null>(null);

  const busy = step === "pdf" || step === "sign" || step === "confirm";

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await authFetch("/api/formats", { action: "list" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(data.error ?? "Could not load formats.");
        const ready = (data.formats as ReadyFormat[]).filter((f) => f.status === "Generated");
        setFormats(ready);
        setFormatId((cur) => cur || ready[0]?.id || "");
      } catch (err) {
        if (active) setErrorMsg(err instanceof Error ? err.message : "Could not load formats.");
      } finally {
        if (active) setFormatsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [authFetch]);

  const format = formats.find((f) => f.id === formatId) ?? null;
  const letterheads = me?.company.letterheads ?? [];
  const activeLetterhead =
    selectedLetterheadId === "none"
      ? null
      : letterheads.find((lh) => lh.id === selectedLetterheadId) ?? letterheads[0] ?? null;

  const inputsKey = JSON.stringify([formatId, employeeName.trim(), nic.trim(), position.trim(), startDate, stillEmployed, stillEmployed ? "" : endDate, keyDuty.trim(), performance]);
  const previewReady = generatedKey !== "" && generatedKey === inputsKey;

  function buildVars() {
    return {
      company_name: me?.company.name ?? "",
      employee_name: employeeName,
      nic,
      position,
      start_date: startDate ? formatDateOnly(startDate) : "",
      end_date: stillEmployed ? "date" : endDate ? formatDateOnly(endDate) : "",
      issue_date: formatDateOnly(todayIso()),
    };
  }

  const baseText = format ? renderTemplate(format.body, buildVars()) : "";
  const finalBody = aiLine.trim() ? `${baseText}\n\n${aiLine.trim()}` : baseText;
  const willUseAi = isAiDesignation(position);

  async function getFreshLaceWallet(): Promise<{ wallet: BrowserWallet; address: string }> {
    if (!me) throw new Error("Company context not loaded.");
    const mesh = await import("@meshsdk/core");

    let wallet: BrowserWallet;
    try {
      wallet = await mesh.BrowserWallet.enable("lace");
    } catch {
      throw new Error("Could not open Lace. Install the Lace extension, unlock it, refresh this page and try again.");
    }
    if ((await wallet.getNetworkId()) !== 0) {
      throw new Error("Lace is on the Cardano mainnet. Switch Lace to the Preprod test network and connect again.");
    }

    const address = await wallet.getChangeAddress();
    const connectedKey = walletKey(address);
    const registeredKey = walletKey(me.company.walletAddress);
    if (!registeredKey) {
      throw new Error("No wallet is connected to your company yet. Open Settings, connect your Lace wallet there, then come back.");
    }
    if (!connectedKey || !registeredKey || connectedKey !== registeredKey) {
      throw new Error("This is not the wallet your company registered with. Switch to the registered wallet in Lace and connect again, or change the company wallet in Account Settings.");
    }

    walletRef.current = wallet;
    setWalletAddress(address);
    return { wallet, address };
  }

  async function handleConnect() {
    setConnectError("");
    setConnecting(true);
    try {
      await getFreshLaceWallet();
    } catch (err) {
      walletRef.current = null;
      setWalletAddress("");
      setConnectError(err instanceof Error ? err.message : "Could not connect the wallet.");
    } finally {
      setConnecting(false);
    }
  }

  function validateInputs(): string | null {
    if (!format) return "Choose a format first.";
    if (!employeeName.trim() || !position.trim() || !startDate) {
      return "Employee name, position and start date are required.";
    }
    if (!stillEmployed) {
      if (!endDate) return "Enter the end date, or tick that the employee is still working here.";
      if (endDate < startDate) return "The end date cannot be before the start date.";
    }
    return null;
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    const problem = validateInputs();
    if (problem) {
      setErrorMsg(problem);
      return;
    }

    setGenerating(true);
    try {
      let line = "";
      if (isAiDesignation(position)) {
        const res = await authFetch("/api/ai/generate", {
          mode: "single",
          items: [
            {
              position: position.trim(),
              startDate,
              endDate: stillEmployed ? "" : endDate,
              stillEmployed,
              keyDuty: keyDuty.trim(),
              performance,
            },
          ],
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "Robin AI could not write the text.");
        line = (data.lines?.[0] as string | null) ?? "";
      }
      setAiLine(line);
      setGeneratedKey(inputsKey);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Robin AI could not write the text.");
    } finally {
      setGenerating(false);
    }
  }

  async function confirm(record: Pending) {
    setStep("confirm");
    setErrorMsg("");
    try {
      await confirmLetterOnServer(authFetch, record);
      setIssued(record);
      setPending(null);
      setStep("done");
      triggerDownload(record.blobUrl, record.fileName);
      void refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
      setPending(record);
      setStep("timeout");
    }
  }

  async function handleRecord() {
    setErrorMsg("");
    if (!me || !format) return;
    if (me.company.subscriptionPlan === "Free" && me.stats.letters >= 5) {
      setErrorMsg("Free plan limit reached (5 service letters). Please upgrade to Premium ($10/month).");
      return;
    }
    if (!walletAddress) {
      setErrorMsg("Connect your company wallet first.");
      return;
    }
    const problem = validateInputs();
    if (problem || !previewReady) {
      setErrorMsg(problem ?? "Press Generate again. The details changed after the preview.");
      return;
    }

    try {
      setStep("pdf");
      const letterId = crypto.randomUUID();
      const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || window.location.origin).replace(/\/+$/, "");
      const verifyUrl = `${baseUrl}/verify/${letterId}`;
      const letterheadPdfBytes = await fetchLetterheadBytes(activeLetterhead?.path ?? null);

      const bytes = await generateLetterPdf({
        letterId,
        companyName: me.company.name,
        employeeName: employeeName.trim(),
        body: finalBody,
        signerName: format.signerName,
        signerTitle: format.signerTitle,
        issueDate: todayIso(),
        verifyUrl,
        letterheadPdfBytes,
      });
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      const letterHash = await sha256Hex(blob);
      const blobUrl = URL.createObjectURL(blob);

      setStep("sign");
      const { wallet } = await getFreshLaceWallet();
      const { issueLetterOnChain } = await import("@/lib/letter-tx");
      const { txHash } = await issueLetterOnChain(wallet, letterHash);

      await confirm({
        letterId,
        letterHash,
        txHash,
        employeeName: employeeName.trim(),
        position: position.trim(),
        formatId: format.id,
        workStatus: stillEmployed ? "active" : "resigned",
        fileName: `service-letter-${slug(employeeName)}.pdf`,
        blobUrl,
        verifyUrl,
      });
    } catch (err) {
      setStep("idle");
      const message = err instanceof Error ? err.message : String(err);
      if (/shutdown|no longer be used/i.test(message)) {
        walletRef.current = null;
        setWalletAddress("");
      }
      setErrorMsg(friendlyChainError(message));
      console.error(err);
    }
  }

  function resetForNext() {
    if (issued) URL.revokeObjectURL(issued.blobUrl);
    setIssued(null);
    setPending(null);
    setStep("idle");
    setErrorMsg("");
    setEmployeeName("");
    setNic("");
    setPosition("");
    setStartDate("");
    setEndDate("");
    setStillEmployed(false);
    setKeyDuty("");
    setPerformance("");
    setAiLine("");
    setGeneratedKey("");
  }

  if (!me) return null;

  const isPremium = me.company.subscriptionPlan === "Premium";
  const freeLimitReached = me.company.subscriptionPlan === "Free" && me.stats.letters >= 5;

  if (mode === "single" && step === "done" && issued) {
    const rows = [
      { label: "Verification link (also in the QR code)", value: issued.verifyUrl, href: issued.verifyUrl },
      { label: "Cardano transaction", value: issued.txHash, href: `https://preprod.cardanoscan.io/transaction/${issued.txHash}` },
      { label: "Letter fingerprint (SHA-256)", value: issued.letterHash, href: "" },
    ];
    return (
      <div className="mx-auto max-w-2xl">
        <section className="ai-card vf-card-glow anim-rise relative p-6 text-center sm:p-8">
          <SuccessBadge />
          <span className="vf-fade mt-5 inline-flex rounded-full border border-emerald-300 bg-emerald-100 px-4 py-1 text-sm font-semibold text-emerald-800" style={{ animationDelay: "0.5s" }}>
            Recorded on Cardano
          </span>
          <h1 className="vf-fade mt-3 text-3xl font-bold tracking-tight text-robin-navy" style={{ animationDelay: "0.6s" }}>
            Letter issued
          </h1>
          <p className="vf-fade mt-1 text-sm text-slate-600" style={{ animationDelay: "0.7s" }}>
            The PDF for {issued.employeeName} was downloaded. If it did not start, use the button below.
          </p>

          <div className="mt-6 space-y-4 text-left text-sm">
            <a
              href={issued.blobUrl}
              download={issued.fileName}
              className="ai-cta vf-fade inline-flex w-full items-center justify-center px-4 text-sm"
              style={{ animationDelay: "0.8s" }}
            >
              Download the PDF again
            </a>
            <Notice tone="warn">
              Keep this exact file. If it is changed or created again, its fingerprint will not match the blockchain record.
            </Notice>
            <div className="space-y-3 rounded-2xl border border-robin-blue/15 bg-robin-blue/5 p-4">
              {rows.map((r, idx) => (
                <div key={r.label} className="vf-row" style={{ "--i": idx + 6 } as React.CSSProperties}>
                  <span className="mb-1 block text-xs font-medium text-slate-500">{r.label}</span>
                  {r.href ? (
                    <a href={r.href} target="_blank" rel="noopener noreferrer" className="block break-all rounded-xl border border-robin-navy/10 bg-white p-2.5 text-xs text-robin-blue transition-colors hover:border-robin-blue/40 hover:underline">
                      {r.value}
                    </a>
                  ) : (
                    <code className="block break-all rounded-xl border border-robin-navy/10 bg-white p-2.5 text-xs text-slate-700">{r.value}</code>
                  )}
                </div>
              ))}
            </div>
            <Button variant="outline" className="h-11 w-full rounded-full border-robin-navy/20 text-robin-navy hover:bg-robin-blue/10" onClick={resetForNext}>
              Generate another letter
            </Button>
          </div>
        </section>
      </div>
    );
  }

  const chainOrder = ["pdf", "sign", "confirm"];
  const chainCurrent = step === "timeout" ? 2 : chainOrder.indexOf(step);

  return (
    <div className="space-y-6">
      <AiHero mode={mode} onMode={setMode} busy={busy} isPremium={isPremium} />

      {!me.company.verified && (
        <Notice tone="warn">
          Your company is not verified yet. You can issue letters, but scanners will see &quot;Not verified&quot; until
          Robin&apos;s team approves it.
        </Notice>
      )}

      {formatsLoading ? (
        <LoadingCards />
      ) : formats.length === 0 ? (
        <section className="ai-card anim-rise border-dashed p-6 text-sm text-slate-700">
          You have no ready formats yet. Go to{" "}
          <Link href="/dashboard/formats" className="font-medium text-robin-blue underline">
            Manage Formats
          </Link>
          , create one and press <strong>Generate</strong>.
        </section>
      ) : mode === "bulk" ? (
        isPremium ? (
          <div key="bulk" className="vf-fade">
            <AiBulkSection
              companyName={me.company.name}
              letterheads={letterheads}
              formats={formats}
              walletAddress={walletAddress}
              connecting={connecting}
              connectError={connectError}
              onConnectWallet={handleConnect}
              getFreshLaceWallet={getFreshLaceWallet}
              authFetch={authFetch}
              onRefreshDashboard={refresh}
            />
          </div>
        ) : (
          <section className="ai-card anim-rise relative overflow-hidden p-6 sm:p-8">
            <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-sky-300/30 blur-3xl" />
            <h2 className="text-xl font-semibold text-robin-navy">Bulk generation is a Premium feature</h2>
            <p className="mt-1 max-w-xl text-sm text-slate-600">
              Upload an Excel sheet and let Robin AI write and record all your letters at once. Upgrade to Premium ($10/month).
            </p>
            <Link href="/dashboard/subscription" className="ai-cta mt-5 inline-flex items-center px-6 text-sm">
              Upgrade to Premium
            </Link>
          </section>
        )
      ) : freeLimitReached ? (
        <section className="ai-card anim-rise relative overflow-hidden p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-red-800">Free Plan Limit Reached (5/5 Letters)</h2>
          <p className="mt-1 text-sm text-slate-600">Upgrade to Premium ($10/month) to issue unlimited service letters.</p>
          <Link href="/dashboard/subscription" className="ai-cta mt-5 inline-flex items-center px-6 text-sm">
            Upgrade to Premium
          </Link>
        </section>
      ) : (
        <>
          <StepCard
            n={1}
            title="Company wallet"
            description="Letters are signed with the wallet your company registered with."
            done={!!walletAddress}
            delay={60}
          >
            <div className="space-y-3">
              {walletAddress ? (
                <div className="ai-pop-in space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
                  <span className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                    <span className="vf-halo size-2 rounded-full bg-white" aria-hidden />
                    Wallet connected
                  </span>
                  <code className="block break-all text-xs text-slate-600">{walletAddress}</code>
                </div>
              ) : (
                <Button type="button" onClick={handleConnect} disabled={connecting} className="ai-cta px-6">
                  {connecting ? <Thinking text="Connecting" /> : "Connect Lace wallet"}
                </Button>
              )}
              {connectError && <Notice tone="error">{connectError}</Notice>}
            </div>
          </StepCard>

          <form onSubmit={handleGenerate} className="space-y-6">
            <StepCard n={2} title="Letter details" description="Use English letters only." done={previewReady} delay={140}>
              <div className="space-y-4">
                <fieldset disabled={busy || generating} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <Label htmlFor="aiFormat">Format *</Label>
                      <select id="aiFormat" value={formatId} onChange={(e) => setFormatId(e.target.value)} className={`${AI_FIELD} w-full`}>
                        {formats.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field>
                      <Label htmlFor="aiLetterhead">Company Letterhead</Label>
                      <select
                        id="aiLetterhead"
                        value={activeLetterhead?.id ?? "none"}
                        onChange={(e) => setSelectedLetterheadId(e.target.value)}
                        className={`${AI_FIELD} w-full`}
                      >
                        {letterheads.map((lh) => (
                          <option key={lh.id} value={lh.id}>
                            {lh.name}
                          </option>
                        ))}
                        <option value="none">Default Robin Header (No Letterhead)</option>
                      </select>
                    </Field>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <Label htmlFor="aiName">Employee name *</Label>
                      <Input id="aiName" className={AI_FIELD} value={employeeName} onChange={(e) => setEmployeeName(e.target.value)} maxLength={120} required />
                    </Field>
                    <Field>
                      <Label htmlFor="aiNic">NIC number (optional)</Label>
                      <Input id="aiNic" className={AI_FIELD} value={nic} onChange={(e) => setNic(e.target.value)} maxLength={20} />
                    </Field>
                  </div>

                  <Field>
                    <Label htmlFor="aiPosition">Designation / position *</Label>
                    <Input id="aiPosition" className={AI_FIELD} value={position} onChange={(e) => setPosition(e.target.value)} maxLength={120} placeholder="e.g. HR Manager" required />
                    <p className="text-xs text-slate-500">Robin AI adds a short sentence about this designation to the letter.</p>
                  </Field>

                  {willUseAi && (
                    <div className="ai-pop-in grid gap-4 rounded-2xl border border-robin-blue/20 bg-robin-blue/5 p-4 sm:grid-cols-2">
                      <Field>
                        <Label htmlFor="aiDuty">Key duty to highlight (optional)</Label>
                        <Input id="aiDuty" className={AI_FIELD} value={keyDuty} onChange={(e) => setKeyDuty(e.target.value)} maxLength={100} placeholder="e.g. leading the recruitment team" />
                      </Field>
                      <Field>
                        <Label htmlFor="aiPerf">Performance (optional)</Label>
                        <select id="aiPerf" value={performance} onChange={(e) => setPerformance(e.target.value)} className={`${AI_FIELD} w-full`}>
                          <option value="">Do not mention</option>
                          {PERFORMANCE_LEVELS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <Label htmlFor="aiStart">Start date *</Label>
                      <Input id="aiStart" className={AI_FIELD} type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
                    </Field>
                    <Field>
                      <Label htmlFor="aiEnd">End date</Label>
                      <Input id="aiEnd" className={AI_FIELD} type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} disabled={stillEmployed} />
                    </Field>
                  </div>

                  <ToggleRow checked={stillEmployed} onChange={setStillEmployed}>
                    The employee is still working here
                  </ToggleRow>
                </fieldset>

                <Button
                  type="submit"
                  disabled={busy || generating || !format}
                  className={`ai-cta w-full ${generating ? "ai-cta--busy" : ""}`}
                >
                  {generating ? <Thinking text="Robin AI is writing" /> : willUseAi ? "Generate with Robin AI" : "Generate preview"}
                </Button>

                {errorMsg && <Notice tone="error">{errorMsg}</Notice>}

                {previewReady && (
                  <div className="space-y-4">
                    <p className="text-sm font-medium text-robin-navy">Letter preview</p>
                    <div className="ai-paper whitespace-pre-line p-5 text-sm leading-relaxed text-slate-800">{baseText}</div>

                    {willUseAi && (
                      <div className="ai-pop-in space-y-1.5" style={{ animationDelay: "0.25s" }}>
                        <Label htmlFor="aiLine" className="inline-flex items-center gap-1.5">
                          Robin AI sentence (you can edit it)
                        </Label>
                        <div className="vp-card rounded-[0.9rem]" data-on="true">
                          <textarea
                            id="aiLine"
                            value={aiLine}
                            onChange={(e) => setAiLine(e.target.value.slice(0, AI_MAX_LINE_CHARS))}
                            disabled={busy}
                            rows={3}
                            placeholder="Robin AI did not return a sentence. You can type one or leave this empty."
                            className={`${AI_FIELD} ai-field--area w-full`}
                          />
                        </div>
                        <p className="text-xs text-slate-500">
                          AI text can be wrong. Please read it before you issue the letter. {aiLine.length}/{AI_MAX_LINE_CHARS}
                        </p>
                      </div>
                    )}
                    <p className="text-xs text-slate-500">
                      Signed by {format?.signerName}, {format?.signerTitle}. The PDF also gets a QR code
                      {activeLetterhead ? ` and uses "${activeLetterhead.name}"` : ""}.
                    </p>
                  </div>
                )}
              </div>
            </StepCard>

            <StepCard
              n={3}
              title="Record on Cardano"
              description="One approval in Lace and the letter is on the blockchain."
              done={false}
              delay={220}
            >
              <div className="space-y-4">
                {(busy || step === "timeout") && <ChainStepper steps={STEPS} current={chainCurrent} />}

                {step === "timeout" && pending ? (
                  <Button type="button" className="ai-cta w-full" onClick={() => void confirm(pending)}>
                    Check again
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={handleRecord}
                    disabled={busy || generating || !walletAddress || !previewReady}
                    className="ai-cta ai-cta--go w-full"
                  >
                    {busy ? <Thinking text="Working" /> : "Generate PDF and Record on Cardano"}
                  </Button>
                )}
                <p className="text-xs text-slate-500">
                  Lace will ask you to approve one small transaction (about 2 test ADA that stays locked in the Robin contract
                  and comes back if you revoke the letter, plus a network fee of under 0.3 ADA).
                </p>
              </div>
            </StepCard>
          </form>
        </>
      )}
    </div>
  );
}
