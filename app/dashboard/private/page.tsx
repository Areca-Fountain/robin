"use client";

import { useCallback, useEffect, useState } from "react";
import { EyeOff, Fingerprint, Lock, ShieldCheck } from "lucide-react";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AI_FIELD,
  AI_OUTLINE,
  Field,
  Notice,
  PageHero,
  StatusPill,
  StepCard,
  SuccessBadge,
  Thinking,
} from "@/components/dashboard/ai-ui";
import { triggerDownload } from "@/lib/confirm-issue";
import { connectLaceMidnight } from "@/lib/midnight/lace-connector";
import { MIDNIGHT_CONTRACT_ADDRESS, MIDNIGHT_NETWORK_ID } from "@/lib/midnight/config";
import {
  buildAttributes,
  isHex32,
  randomSalt,
  serializeCredential,
  toHex,
  todayString,
  type CredentialPackage,
} from "@/lib/midnight/credential";
import {
  commitmentOf,
  createIssuerSecret,
  downloadText,
  getIssuerSecret,
  issuerIdOf,
  parseIssuerBackup,
  saveIssuerSecret,
} from "@/lib/midnight/company-issuer";

interface IssuerRow {
  company_id: string;
  issuer_id: string;
  status: "pending" | "registered" | "removed";
  registered_tx: string | null;
}

interface PrivateLetter {
  id: string;
  commitment: string;
  midnight_tx: string | null;
  issued_at: string;
  revoked: boolean;
  revoked_at: string | null;
  note: string | null;
}

interface IssuedPrivate {
  employeeName: string;
  fileName: string;
  fileUrl: string;
  commitment: string;
  midnightTx: string;
  saveWarning: string;
}

function errText(e: unknown): string {
  if (!(e instanceof Error)) return String(e);
  const cause = (e as Error & { cause?: unknown }).cause;
  return cause instanceof Error ? `${e.message} (${cause.message})` : e.message;
}

export default function PrivateLettersPage() {
  const { me, authFetch } = useCompany();

  const [secret, setSecret] = useState<string | null>(null);
  const [issuerId, setIssuerId] = useState("");
  const [dbIssuer, setDbIssuer] = useState<IssuerRow | null>(null);
  const [letters, setLetters] = useState<PrivateLetter[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // issue form
  const [employeeName, setEmployeeName] = useState("");
  const [nic, setNic] = useState("");
  const [position, setPosition] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [note, setNote] = useState("");

  const [issuedInfo, setIssuedInfo] = useState<IssuedPrivate | null>(null);

  const companyId = me?.company.id ?? "";
  const isOwner = me?.role !== "team";

  const loadStatus = useCallback(async () => {
    const res = await authFetch("/api/midnight/issuers", { action: "status" });
    const json = await res.json().catch(() => ({}));
    if (res.ok) setDbIssuer((json.issuer as IssuerRow) ?? null);
  }, [authFetch]);

  const loadLetters = useCallback(async () => {
    const res = await authFetch("/api/midnight/letters", { action: "list" });
    const json = await res.json().catch(() => ({}));
    if (res.ok) setLetters(json.letters as PrivateLetter[]);
  }, [authFetch]);

  // Load this browser's key, then the saved status and letters.
  useEffect(() => {
    if (!companyId) return;
    let active = true;

    async function init() {
      const s = getIssuerSecret(companyId);
      if (active) setSecret(s);
      if (s) {
        try {
          const id = await issuerIdOf(s);
          if (active) setIssuerId(id);
        } catch (e) {
          if (active) setError(errText(e));
        }
      }
      await Promise.all([loadStatus(), loadLetters()]);
    }

    void init();
    return () => {
      active = false;
    };
  }, [companyId, loadStatus, loadLetters]);

  if (!me) return null;

  const keyMatches = Boolean(dbIssuer && issuerId && dbIssuer.issuer_id === issuerId);
  const registered = dbIssuer?.status === "registered" && keyMatches;

  async function applySecret(hex: string) {
    saveIssuerSecret(companyId, hex);
    setSecret(hex);
    setIssuerId(await issuerIdOf(hex));
  }

  async function handleCreateKey() {
    setError("");
    setNotice("");
    try {
      const hex = createIssuerSecret();
      await applySecret(hex);
      const id = await issuerIdOf(hex);
      downloadText(
        `robin-issuer-key-${me!.company.name.replace(/\W+/g, "-")}.json`,
        JSON.stringify({ issuerSecret: hex, issuerId: id }, null, 2)
      );
      setNotice("Key created. A backup file was downloaded. Keep it safe: it cannot be recovered.");
    } catch (e) {
      setError(errText(e));
    }
  }

  async function handleImportKey(file: File | undefined) {
    if (!file) return;
    setError("");
    setNotice("");
    try {
      await applySecret(parseIssuerBackup(await file.text()));
      setNotice("Key imported into this browser.");
    } catch (e) {
      setError(errText(e));
    }
  }

  function handleDownloadBackup() {
    if (!secret) return;
    downloadText(
      `robin-issuer-key-${me!.company.name.replace(/\W+/g, "-")}.json`,
      JSON.stringify({ issuerSecret: secret, issuerId }, null, 2)
    );
  }

  async function handleEnroll() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await authFetch("/api/midnight/issuers", { action: "enroll", issuerId });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Could not submit the key.");
      setDbIssuer(json.issuer as IssuerRow);
      setNotice("Sent to Robin. An admin will register your company on Midnight.");
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  }

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!secret) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (!MIDNIGHT_CONTRACT_ADDRESS) throw new Error("NEXT_PUBLIC_MIDNIGHT_CONTRACT_ADDRESS is not set.");

      // 0. Plan limit, checked BEFORE anything is sent to the chain.
      const q = await authFetch("/api/midnight/letters", { action: "check_quota" });
      const quota = await q.json().catch(() => ({}));
      if (q.ok && quota.allowed === false) {
        throw new Error(
          "Free plan limit reached (5 service letters in total). Upgrade to Premium for unlimited letters."
        );
      }

      // 1. Build the private attributes and the commitment (all in this browser).
      const built = await buildAttributes({
        employeeName,
        nic,
        position,
        startDate,
        endDate: endDate || undefined,
      });
      const saltHex = toHex(randomSalt());
      const localCommitment = await commitmentOf(built.chain, saltHex);

      // 2. Put ONLY the commitment on Midnight.
      const wallet = await connectLaceMidnight();
      setNotice("Approve in your wallet. Proving can take a minute...");
      const { callIssueLetter } = await import("@/lib/midnight/contract-api");
      const result = await callIssueLetter(wallet, secret, built.chain, saltHex);
      const commitment = isHex32(result.commitmentHex) ? result.commitmentHex : localCommitment;

      // 3. Give the employee their private credential file. Do this FIRST so it is never lost.
      const letterId = crypto.randomUUID();
      const pkg: CredentialPackage = {
        v: 1,
        letterId,
        commitment,
        contractAddress: MIDNIGHT_CONTRACT_ADDRESS,
        network: MIDNIGHT_NETWORK_ID,
        companyName: me!.company.name,
        issuedAt: new Date().toISOString(),
        salt: saltHex,
        attributes: built.json,
        display: {
          employeeName: employeeName.trim(),
          position: position.trim(),
          startDate,
          endDate: built.endDate,
        },
      };
      const credentialName = `robin-credential-${employeeName.trim().replace(/\W+/g, "-")}-${letterId.slice(0, 8)}.json`;
      const credentialUrl = URL.createObjectURL(
        new Blob([serializeCredential(pkg)], { type: "application/json" })
      );
      triggerDownload(credentialUrl, credentialName);

      // 4. Save the public record (no personal data) for the company's list.
      const save = await authFetch("/api/midnight/letters", {
        action: "record",
        letterId,
        commitment,
        midnightTx: result.txId,
        note,
      });
      const saved = await save.json().catch(() => ({}));
      // Show the success screen either way: the letter is on Midnight and the file is downloaded.
      setIssuedInfo({
        employeeName: employeeName.trim(),
        fileName: credentialName,
        fileUrl: credentialUrl,
        commitment,
        midnightTx: result.txId,
        saveWarning: save.ok
          ? ""
          : `Robin could not save it to your list: ${saved.error ?? save.status}`,
      });
      if (save.ok) {
        setEmployeeName("");
        setNic("");
        setPosition("");
        setStartDate("");
        setEndDate("");
        setNote("");
      }
      await loadLetters();
    } catch (err) {
      setError(errText(err));
      console.error(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(letter: PrivateLetter) {
    if (!secret) return;
    if (!window.confirm("Revoke this letter? This is permanent and public.")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const wallet = await connectLaceMidnight();
      setNotice("Approve in your wallet. Proving can take a minute...");
      const { callRevokeLetter } = await import("@/lib/midnight/contract-api");
      await callRevokeLetter(wallet, secret, letter.commitment);

      const res = await authFetch("/api/midnight/letters", { action: "revoked", letterId: letter.id });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(`Revoked on Midnight, but the list was not updated: ${json.error ?? res.status}`);
      setNotice("Letter revoked on Midnight.");
      await loadLetters();
    } catch (err) {
      setError(errText(err));
      console.error(err);
    } finally {
      setBusy(false);
    }
  }

  function handleIssueAnother() {
    if (issuedInfo) URL.revokeObjectURL(issuedInfo.fileUrl);
    setIssuedInfo(null);
    setError("");
    setNotice("");
  }

  if (issuedInfo) {
    const rows = [
      { label: "Midnight transaction", value: issuedInfo.midnightTx },
      { label: "Letter fingerprint (commitment)", value: issuedInfo.commitment },
    ].filter((r) => r.value);
    return (
      <div className="anim-rise mx-auto max-w-2xl">
        <section className="ai-card vf-card-glow relative p-6 text-center sm:p-8">
          <SuccessBadge />
          <span
            className="vf-fade mt-5 inline-flex rounded-full border border-emerald-300 bg-emerald-100 px-4 py-1 text-sm font-semibold text-emerald-800"
            style={{ animationDelay: "0.5s" }}
          >
            Recorded on Midnight
          </span>
          <h1
            className="vf-fade mt-3 text-3xl font-bold tracking-tight text-robin-navy"
            style={{ animationDelay: "0.6s" }}
          >
            Private letter issued
          </h1>
          <p className="vf-fade mt-1 text-sm text-slate-600" style={{ animationDelay: "0.7s" }}>
            The credential file for {issuedInfo.employeeName} was downloaded automatically. Send it
            to the employee. If it did not start, use the button below.
          </p>

          <div className="mt-6 space-y-4 text-left text-sm">
            <button
              type="button"
              onClick={() => triggerDownload(issuedInfo.fileUrl, issuedInfo.fileName)}
              className="ai-cta vf-fade inline-flex w-full items-center justify-center px-4 text-sm"
              style={{ animationDelay: "0.8s" }}
            >
              Download the credential file again
            </button>
            <Notice tone="warn">
              Robin does not keep a copy of this file. If it is lost, the employee cannot prove this
              letter.
            </Notice>
            {issuedInfo.saveWarning && (
              <Notice tone="error">
                The letter IS on Midnight and the file was downloaded. {issuedInfo.saveWarning}
              </Notice>
            )}
            <div className="space-y-3 rounded-2xl border border-robin-blue/15 bg-robin-blue/5 p-4">
              {rows.map((r, idx) => (
                <div key={r.label} className="vf-row" style={{ "--i": idx + 6 } as React.CSSProperties}>
                  <span className="mb-1 block text-xs font-medium text-slate-500">{r.label}</span>
                  <code className="block break-all rounded-xl border border-robin-navy/10 bg-white p-2.5 text-xs text-slate-700">
                    {r.value}
                  </code>
                </div>
              ))}
            </div>
            <Button variant="outline" className={`${AI_OUTLINE} w-full`} onClick={handleIssueAnother}>
              Issue another private letter
            </Button>
          </div>
        </section>
      </div>
    );
  }

  const statusBadge = !dbIssuer ? (
    <StatusPill tone="off">Not submitted</StatusPill>
  ) : dbIssuer.status === "registered" ? (
    <StatusPill tone="ok">Registered on Midnight</StatusPill>
  ) : (
    <StatusPill tone="wait">Waiting for Robin admin</StatusPill>
  );

  const privacy = [
    { icon: Fingerprint, title: "Hash only", text: "Just a fingerprint is recorded." },
    { icon: EyeOff, title: "Hidden from Robin", text: "Employee details never leave your browser." },
    { icon: ShieldCheck, title: "Selective proof", text: "The employee proves only what they choose." },
  ];

  return (
    <div className="space-y-6">
      <PageHero
        icon={Lock}
        title="Private Letters (Midnight)"
        subtitle="The employee's details never go on the blockchain or to Robin. Only a fingerprint is recorded. The employee receives a private credential file and proves what they choose to."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {privacy.map(({ icon: Icon, title, text }, i) => (
          <div
            key={title}
            className="db-card anim-rise flex items-start gap-3 rounded-2xl border border-white/80 bg-white/85 p-4 shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md"
            style={{ "--delay": `${80 + i * 80}ms` } as React.CSSProperties}
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-robin-blue/10 text-robin-blue">
              <Icon className="size-[18px]" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold text-robin-navy">{title}</p>
              <p className="text-xs text-slate-500">{text}</p>
            </div>
          </div>
        ))}
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {notice && <Notice tone="ok">{notice}</Notice>}

      {/* 1. issuer key */}
      <StepCard
        n={1}
        title="Company issuer key"
        description="A secret key kept only in this browser. Robin only sees its hash. Back it up: if it is lost, the company cannot issue or revoke letters."
        done={!!registered}
        delay={200}
      >
        <div className="space-y-4">
          <div>{statusBadge}</div>
          {!secret ? (
            <div className="space-y-4">
              {isOwner && (
                <Button onClick={handleCreateKey} disabled={busy} className="ai-cta px-6">
                  Create issuer key
                </Button>
              )}
              <Field>
                <Label htmlFor="importKey">Or import an existing backup file</Label>
                <Input
                  id="importKey"
                  type="file"
                  accept="application/json"
                  className={`${AI_FIELD} pt-2.5 file:mr-3 file:rounded-full file:bg-robin-blue/10 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-robin-navy`}
                  onChange={(e) => void handleImportKey(e.target.files?.[0])}
                />
              </Field>
            </div>
          ) : (
            <div className="ai-pop-in space-y-4">
              <p className="break-all rounded-2xl border border-robin-blue/15 bg-robin-blue/5 px-4 py-3 text-xs text-slate-600">
                Issuer id: <span className="font-mono">{issuerId || "…"}</span>
              </p>
              {dbIssuer && !keyMatches && (
                <Notice tone="warn">
                  The key in this browser is not the one submitted to Robin. Import the correct backup file.
                </Notice>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={handleDownloadBackup} className={AI_OUTLINE}>
                  Download backup
                </Button>
                {isOwner && (!dbIssuer || !keyMatches) && (
                  <Button onClick={handleEnroll} disabled={busy || !issuerId} className="ai-cta px-6">
                    Submit to Robin for registration
                  </Button>
                )}
              </div>
              {dbIssuer?.status === "pending" && keyMatches && (
                <p className="text-sm text-slate-600">
                  Submitted. Robin&apos;s admin must register this key on Midnight before you can issue letters.
                </p>
              )}
            </div>
          )}
        </div>
      </StepCard>

      {/* 2. issue */}
      <form onSubmit={handleIssue}>
        <StepCard
          n={2}
          title="Issue a private letter"
          description={
            registered
              ? "Fill in the details. They are hashed in your browser and never stored by Robin."
              : "Available once your company is registered on Midnight."
          }
          delay={280}
        >
          <div className={`space-y-4 transition-opacity duration-500 ${registered ? "" : "opacity-60"}`}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Label htmlFor="pn">Employee name</Label>
                <Input id="pn" className={AI_FIELD} value={employeeName} onChange={(e) => setEmployeeName(e.target.value)} required disabled={!registered || busy} />
              </Field>
              <Field>
                <Label htmlFor="pnic">NIC</Label>
                <Input id="pnic" className={AI_FIELD} value={nic} onChange={(e) => setNic(e.target.value)} required disabled={!registered || busy} />
              </Field>
              <Field>
                <Label htmlFor="ppos">Position</Label>
                <Input id="ppos" className={AI_FIELD} value={position} onChange={(e) => setPosition(e.target.value)} required disabled={!registered || busy} />
              </Field>
              <Field>
                <Label htmlFor="pnote">Internal reference (optional, no personal data)</Label>
                <Input id="pnote" className={AI_FIELD} value={note} maxLength={60} onChange={(e) => setNote(e.target.value)} disabled={!registered || busy} />
              </Field>
              <Field>
                <Label htmlFor="pstart">Start date</Label>
                <Input id="pstart" className={AI_FIELD} type="date" max={todayString()} value={startDate} onChange={(e) => setStartDate(e.target.value)} required disabled={!registered || busy} />
              </Field>
              <Field>
                <Label htmlFor="pend">End date (leave empty for a current employee)</Label>
                <Input id="pend" className={AI_FIELD} type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} disabled={!registered || busy} />
              </Field>
            </div>
            <Button type="submit" disabled={!registered || busy} className={`ai-cta w-full ${busy ? "ai-cta--busy" : ""}`}>
              {busy ? <Thinking text="Working, approve in your wallet" /> : "Issue private letter"}
            </Button>
          </div>
        </StepCard>
      </form>

      {/* 3. list */}
      <StepCard n={3} title="Issued private letters" description="Only the public fingerprint and dates are listed." delay={360}>
        <div className="space-y-2">
          {letters.length === 0 && (
            <p className="rounded-2xl border border-dashed border-robin-navy/15 px-4 py-8 text-center text-sm text-slate-500">
              No private letters yet.
            </p>
          )}
          {letters.map((l, idx) => (
            <div
              key={l.id}
              className="vf-row flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-robin-navy/10 bg-white/70 px-4 py-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-robin-blue/40 hover:bg-white hover:shadow-[0_10px_26px_rgba(15,61,138,0.10)]"
              style={{ "--i": Math.min(idx, 12) } as React.CSSProperties}
            >
              <div className="min-w-0 text-sm">
                <p className="font-medium text-slate-900">
                  {l.note || "Letter"}{" "}
                  <span className="rounded-full bg-robin-navy/5 px-2 py-0.5 font-mono text-xs text-slate-500">{l.commitment.slice(0, 12)}…</span>
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Issued {new Date(l.issued_at).toLocaleDateString()}
                  {l.revoked && l.revoked_at ? ` · revoked ${new Date(l.revoked_at).toLocaleDateString()}` : ""}
                </p>
              </div>
              {l.revoked ? (
                <StatusPill tone="bad">Revoked</StatusPill>
              ) : (
                <Button size="sm" variant="outline" className="h-8 rounded-full border-red-200 px-4 text-red-700 hover:bg-red-50" disabled={busy || !secret || !keyMatches} onClick={() => void handleRevoke(l)}>
                  Revoke
                </Button>
              )}
            </div>
          ))}
        </div>
      </StepCard>
    </div>
  );
}
