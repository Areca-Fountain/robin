"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FileText } from "lucide-react";
import type { BrowserWallet } from "@meshsdk/core";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import { BulkIssueSection } from "@/components/dashboard/BulkIssueSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AI_FIELD,
  AI_OUTLINE,
  ChainStepper,
  Field,
  LoadingCards,
  ModeSwitch,
  Notice,
  PageHero,
  QuotaBar,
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
import { PrivateLettersPromo } from "@/components/dashboard/PrivateLettersCard";
import { triggerDownload } from "@/lib/confirm-issue";

const POLL_INTERVAL_MS = 5000;
const POLL_MAX_TRIES = 36;

interface Format {
  id: string;
  name: string;
  body: string;
  signerName: string;
  signerTitle: string;
  status: "Draft" | "Generated";
}

interface PendingRecord {
  letterId: string;
  letterHash: string;
  txHash: string;
  employeeName: string;
  position: string;
  formatId: string;
  workStatus: "active" | "resigned";
  fileName: string;
  blobUrl: string;
  verifyUrl: string;
}

interface IssuedLetter {
  letterId: string;
  txHash: string;
  letterHash: string;
  employeeName: string;
  fileName: string;
  blobUrl: string;
  verifyUrl: string;
}

type Step = "idle" | "pdf" | "sign" | "submit" | "confirm" | "done" | "timeout";
type IssueMode = "single" | "bulk";

const STEP_LABELS = [
  { key: "pdf", label: "Creating the PDF" },
  { key: "sign", label: "Approve in Lace" },
  { key: "submit", label: "Sending to Cardano" },
  { key: "confirm", label: "Waiting for confirmation" },
];

function slug(text: string): string {
  return (
    text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) ||
    "employee"
  );
}

export default function IssueLetterPage() {
  const { me, authFetch, refresh } = useCompany();
  const walletRef = useRef<BrowserWallet | null>(null);

  const [mode, setMode] = useState<IssueMode>("single");

  const [formats, setFormats] = useState<Format[]>([]);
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

  const [step, setStep] = useState<Step>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [pendingRecord, setPendingRecord] = useState<PendingRecord | null>(null);
  const [issued, setIssued] = useState<IssuedLetter | null>(null);

  const busy = step === "pdf" || step === "sign" || step === "submit" || step === "confirm";

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      try {
        const res = await authFetch("/api/formats", { action: "list" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(data.error ?? "Could not load formats.");
        const ready = (data.formats as Format[]).filter((f) => f.status === "Generated");
        setFormats(ready);
        setFormatId((current) => current || ready[0]?.id || "");
      } catch (err) {
        if (active) setErrorMsg(err instanceof Error ? err.message : "Could not load formats.");
      } finally {
        if (active) setFormatsLoading(false);
      }
    }
    void initialLoad();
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

  const preview = format ? renderTemplate(format.body, buildVars()) : "";

  async function getFreshLaceWallet(): Promise<{ wallet: BrowserWallet; address: string }> {
    if (!me) throw new Error("Company context not loaded.");
    const mesh = await import("@meshsdk/core");

    let wallet: BrowserWallet;
    try {
      wallet = await mesh.BrowserWallet.enable("lace");
    } catch {
      throw new Error(
        "Could not open Lace. Install the Lace extension, unlock it, refresh this page and try again."
      );
    }

    if ((await wallet.getNetworkId()) !== 0) {
      throw new Error(
        "Lace is on the Cardano mainnet. Switch Lace to the Preprod test network and connect again."
      );
    }

    const address = await wallet.getChangeAddress();
    const connectedKey = walletKey(address);
    const registeredKey = walletKey(me.company.walletAddress);
    if (!registeredKey) {
      throw new Error(
        "No wallet is connected to your company yet. Open Settings, connect your Lace wallet there, then come back."
      );
    }
    if (!connectedKey || !registeredKey || connectedKey !== registeredKey) {
      throw new Error(
        "This is not the wallet your company registered with. Switch to the registered wallet in Lace and connect again, or change the company wallet in Account Settings."
      );
    }

    walletRef.current = wallet;
    setWalletAddress(address);
    return { wallet, address };
  }

  async function handleConnect() {
    if (!me) return;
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

  async function confirmOnServer(record: PendingRecord) {
    setStep("confirm");
    setErrorMsg("");
    let failures = 0;

    for (let attempt = 0; attempt < POLL_MAX_TRIES; attempt++) {
      try {
        const res = await authFetch("/api/issue", {
          letterId: record.letterId,
          letterHash: record.letterHash,
          txHash: record.txHash,
          employeeName: record.employeeName,
          position: record.position,
          formatId: record.formatId,
          workStatus: record.workStatus,
        });
        const data = await res.json().catch(() => ({}));

        if (res.status === 200 && data.status === "issued") {
          setIssued({
            letterId: record.letterId,
            txHash: record.txHash,
            letterHash: record.letterHash,
            employeeName: record.employeeName,
            fileName: record.fileName,
            blobUrl: record.blobUrl,
            verifyUrl: record.verifyUrl,
          });
          setPendingRecord(null);
          setStep("done");
          // Save the PDF straight away so the company never has to hunt for it.
          triggerDownload(record.blobUrl, record.fileName);
          void refresh();
          return;
        }

        if (res.status === 202) {
          failures = 0;
        } else if (res.status === 502) {
          failures++;
          if (failures >= 4) throw new Error(data.error ?? "The blockchain data service is not responding.");
        } else {
          throw new Error(data.error ?? "The server could not record this letter.");
        }
      } catch (err) {
        if (err instanceof TypeError) {
          failures++;
          if (failures >= 4) {
            setErrorMsg("Lost connection to the server. Check your internet and press Check again.");
            setPendingRecord(record);
            setStep("timeout");
            return;
          }
        } else {
          setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
          setPendingRecord(record);
          setStep("timeout");
          return;
        }
      }
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    }

    setErrorMsg(
      "Cardano has not confirmed the transaction yet. Your letter is safe. Press Check again in a minute."
    );
    setPendingRecord(record);
    setStep("timeout");
  }

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (!me || !format) {
      setErrorMsg("Choose a format first.");
      return;
    }
    if (me.company.subscriptionPlan === "Free" && me.stats.letters >= 5) {
      setErrorMsg("Free plan limit reached (5 service letters). Please upgrade to Premium ($10/month).");
      return;
    }
    if (!walletAddress) {
      setErrorMsg("Connect your company wallet first.");
      return;
    }
    if (!employeeName.trim() || !position.trim() || !startDate) {
      setErrorMsg("Employee name, position and start date are required.");
      return;
    }
    if (!stillEmployed) {
      if (!endDate) {
        setErrorMsg("Enter the end date, or tick that the employee is still working here.");
        return;
      }
      if (endDate < startDate) {
        setErrorMsg("The end date cannot be before the start date.");
        return;
      }
    }

    try {
      setStep("pdf");
      const letterId = crypto.randomUUID();
      const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || window.location.origin).replace(/\/+$/, "");
      const verifyUrl = `${baseUrl}/verify/${letterId}`;
      const letterheadPdfBytes = await fetchLetterheadBytes(activeLetterhead?.path ?? null);

      const pdfBytes = await generateLetterPdf({
        letterId,
        companyName: me.company.name,
        employeeName: employeeName.trim(),
        body: renderTemplate(format.body, buildVars()),
        signerName: format.signerName,
        signerTitle: format.signerTitle,
        issueDate: todayIso(),
        verifyUrl,
        letterheadPdfBytes,
      });

      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      const letterHash = await sha256Hex(blob);
      const blobUrl = URL.createObjectURL(blob);
      const fileName = `service-letter-${slug(employeeName)}.pdf`;
      const workStatus = stillEmployed ? "active" : "resigned";

      setStep("sign");
      const { wallet } = await getFreshLaceWallet();
      const { issueLetterOnChain } = await import("@/lib/letter-tx");

      const { txHash } = await issueLetterOnChain(wallet, letterHash);

      await confirmOnServer({
        letterId,
        letterHash,
        txHash,
        employeeName: employeeName.trim(),
        position: position.trim(),
        formatId: format.id,
        workStatus,
        fileName,
        blobUrl,
        verifyUrl,
      });
    } catch (err) {
      setStep("idle");
      const message = err instanceof Error ? err.message : String(err);
      if (/declin|reject|cancel|denied/i.test(message)) {
        setErrorMsg("You cancelled the request in Lace. Nothing was sent.");
      } else if (/confirmation prompt/i.test(message)) {
        setErrorMsg(
          "Lace could not open its popup window. Click the Lace extension icon in your browser toolbar to make sure it is unlocked and no old popup is open, then try again."
        );
      } else if (/shutdown|no longer be used/i.test(message)) {
        walletRef.current = null;
        setWalletAddress("");
        setErrorMsg("Lace wallet session disconnected. Please click 'Connect Lace wallet' again.");
      } else if (/insufficient|utxo|balance/i.test(message)) {
        setErrorMsg(
          "Not enough test ADA in this wallet. Get free Preprod ADA from the Cardano testnet faucet and try again."
        );
      } else {
        setErrorMsg(`Could not issue the letter: ${message}`);
      }
      console.error(err);
    }
  }

  function resetForNext() {
    if (issued) URL.revokeObjectURL(issued.blobUrl);
    setIssued(null);
    setPendingRecord(null);
    setStep("idle");
    setErrorMsg("");
    setEmployeeName("");
    setNic("");
    setPosition("");
    setStartDate("");
    setEndDate("");
    setStillEmployed(false);
  }

  if (!me) return null;

  const isFreeLimitReached =
    me.company.subscriptionPlan === "Free" && me.stats.letters >= 5;

  if (mode === "single" && step === "done" && issued) {
    const rows = [
      { label: "Verification link (also in the QR code)", value: issued.verifyUrl, href: issued.verifyUrl },
      { label: "Cardano transaction", value: issued.txHash, href: `https://preprod.cardanoscan.io/transaction/${issued.txHash}` },
      { label: "Letter fingerprint (SHA-256)", value: issued.letterHash, href: "" },
    ];
    return (
      <div className="anim-rise mx-auto max-w-2xl">
        <section className="ai-card vf-card-glow relative p-6 text-center sm:p-8">
          <SuccessBadge />
          <span className="vf-fade mt-5 inline-flex rounded-full border border-emerald-300 bg-emerald-100 px-4 py-1 text-sm font-semibold text-emerald-800" style={{ animationDelay: "0.5s" }}>
            Recorded on Cardano
          </span>
          <h1 className="vf-fade mt-3 text-3xl font-bold tracking-tight text-robin-navy" style={{ animationDelay: "0.6s" }}>
            Letter issued
          </h1>
          <p className="vf-fade mt-1 text-sm text-slate-600" style={{ animationDelay: "0.7s" }}>
            The fingerprint of this letter is now on the blockchain. The PDF for {issued.employeeName} was downloaded automatically. If it did not start, use the button below.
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
              Download it now and keep this exact file. If it is changed or created again, its fingerprint will not match the blockchain record.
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
            <Button variant="outline" className={`${AI_OUTLINE} w-full`} onClick={resetForNext}>
              Issue another letter
            </Button>
          </div>
        </section>
      </div>
    );
  }

  const chainOrder = ["pdf", "sign", "submit", "confirm"];
  const chainCurrent = step === "timeout" ? 3 : chainOrder.indexOf(step);

  return (
    <div className="space-y-6">
      <PageHero
        icon={FileText}
        title="Issue Service Letter"
        subtitle="Issue a single service letter or upload an Excel sheet to generate letters in bulk."
        actions={<ModeSwitch mode={mode} onMode={setMode} busy={busy} bulkLabel="Bulk (Excel)" />}
      />

      <div className="anim-rise" style={{ "--delay": "60ms" } as React.CSSProperties}>
        <PrivateLettersPromo variant="issue" />
      </div>

      {/* Free Plan Limit Banner */}
      {me.company.subscriptionPlan === "Free" && (
        <section
          className={`ai-card anim-rise flex flex-col justify-between gap-4 px-5 py-4 text-sm sm:flex-row sm:items-center ${
            isFreeLimitReached ? "ai-card--alert" : ""
          }`}
          style={{ "--delay": "100ms" } as React.CSSProperties}
        >
          <div className="min-w-0 flex-1 space-y-2">
            <p className={isFreeLimitReached ? "text-red-900" : "text-robin-navy"}>
              <strong>Free Plan Quota:</strong> {me.stats.letters} of 5 service letters used.
              {isFreeLimitReached
                ? " Upgrade to Premium ($10/month) to issue unlimited letters."
                : " Upgrade anytime for unlimited letters."}
            </p>
            <QuotaBar used={me.stats.letters} limit={5} />
          </div>
          <Link href="/dashboard/subscription" className="ai-cta inline-flex shrink-0 items-center px-5 text-sm">
            Upgrade ($10/mo)
          </Link>
        </section>
      )}

      {!me.company.verified && (
        <Notice tone="warn">
          Your company is not verified yet. You can issue letters, but scanners will see
          &quot;Not verified&quot; until Robin&apos;s team approves it.
        </Notice>
      )}

      {isFreeLimitReached ? (
        <section className="ai-card anim-rise relative overflow-hidden p-6 sm:p-8">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-sky-300/30 blur-3xl" />
          <h2 className="text-xl font-semibold text-red-800">Free Plan Limit Reached (5/5 Letters)</h2>
          <p className="mt-1 max-w-xl text-sm text-slate-600">
            You have issued all 5 service letters included in the Free Plan. Upgrade to the Premium Plan ($10/month) via PayHere to unlock unlimited service letters.
          </p>
          <Link href="/dashboard/subscription" className="ai-cta mt-5 inline-flex items-center px-6 text-sm">
            Upgrade to Premium ($10/month)
          </Link>
        </section>
      ) : formatsLoading ? (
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
        <div key="bulk" className="vf-fade">
          <BulkIssueSection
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
        <>
          <StepCard
            n={1}
            title="Company wallet"
            description="Letters are paid for and signed with the wallet your company registered with."
            done={!!walletAddress}
            delay={140}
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

          <form onSubmit={handleIssue} className="space-y-6">
            <StepCard n={2} title="Letter details" description="Use English letters only." done={!!employeeName.trim() && !!position.trim() && !!startDate} delay={220}>
              <div className="space-y-4">
                <fieldset disabled={busy} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <Label htmlFor="format">Format *</Label>
                      <select id="format" value={formatId} onChange={(e) => setFormatId(e.target.value)} className={`${AI_FIELD} w-full`}>
                        {formats.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field>
                      <Label htmlFor="singleLetterhead">Company Letterhead</Label>
                      <select
                        id="singleLetterhead"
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
                      <Label htmlFor="employeeName">Employee name *</Label>
                      <Input id="employeeName" className={AI_FIELD} value={employeeName} onChange={(e) => setEmployeeName(e.target.value)} maxLength={120} required />
                    </Field>
                    <Field>
                      <Label htmlFor="nic">NIC number (optional)</Label>
                      <Input id="nic" className={AI_FIELD} value={nic} onChange={(e) => setNic(e.target.value)} maxLength={20} />
                    </Field>
                  </div>

                  <Field>
                    <Label htmlFor="position">Position / designation *</Label>
                    <Input id="position" className={AI_FIELD} value={position} onChange={(e) => setPosition(e.target.value)} maxLength={120} required />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <Label htmlFor="startDate">Start date *</Label>
                      <Input id="startDate" className={AI_FIELD} type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
                    </Field>
                    <Field>
                      <Label htmlFor="endDate">End date</Label>
                      <Input id="endDate" className={AI_FIELD} type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} disabled={stillEmployed} />
                    </Field>
                  </div>

                  <ToggleRow checked={stillEmployed} onChange={setStillEmployed}>
                    The employee is still working here
                  </ToggleRow>
                </fieldset>

                <div className="space-y-2 pt-2">
                  <p className="text-sm font-medium text-robin-navy">Letter preview</p>
                  <div className="ai-paper whitespace-pre-line p-5 text-sm leading-relaxed text-slate-800">{preview}</div>
                  {format && (
                    <p className="text-xs text-slate-500">
                      Signed by {format.signerName}, {format.signerTitle}. The PDF also gets a
                      QR code{activeLetterhead ? ` and uses "${activeLetterhead.name}"` : ""}.
                    </p>
                  )}
                </div>

                {errorMsg && <Notice tone="error">{errorMsg}</Notice>}
              </div>
            </StepCard>

            <StepCard
              n={3}
              title="Record on Cardano"
              description="One approval in Lace and the letter is on the blockchain."
              delay={300}
            >
              <div className="space-y-4">
                {(busy || step === "timeout") && <ChainStepper steps={STEP_LABELS} current={chainCurrent} />}

                {step === "timeout" && pendingRecord ? (
                  <Button type="button" className="ai-cta w-full" onClick={() => void confirmOnServer(pendingRecord)}>
                    Check again
                  </Button>
                ) : (
                  <Button type="submit" disabled={busy || !walletAddress || !format} className="ai-cta ai-cta--go w-full">
                    {busy ? <Thinking text="Working" /> : "Create PDF and record on Cardano"}
                  </Button>
                )}
                <p className="text-xs text-slate-500">
                  Lace will ask you to approve one small transaction (about 2 test ADA that stays
                  locked in the Robin contract and comes back if you revoke the letter, plus a
                  network fee of under 0.3 ADA).
                </p>
              </div>
            </StepCard>
          </form>
        </>
      )}
    </div>
  );
}
