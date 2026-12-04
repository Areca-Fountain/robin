"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Building2, Check, FileText, KeyRound, Wallet } from "lucide-react";
import { uploadDocument, type UploadPurpose } from "@/lib/documents-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FileDrop from "@/components/register/FileDrop";
import {
  AI_FIELD,
  AI_OUTLINE,
  Field,
  Notice,
  PageHero,
  StatusPill,
  StepCard,
  SuccessBadge,
} from "@/components/dashboard/ai-ui";
import { Collapse, PasswordField, StrengthMeter } from "@/components/dashboard/settings-ui";
import { cn } from "@/lib/utils";

interface CardanoWalletApi {
  getUsedAddresses: () => Promise<string[]>;
  getUnusedAddresses: () => Promise<string[]>;
  getChangeAddress: () => Promise<string>;
}

interface LaceProvider {
  enable: () => Promise<CardanoWalletApi>;
  isEnabled: () => Promise<boolean>;
}

interface SubmittedApplication {
  id: string;
  username?: string;
  rep_name: string;
  rep_email: string;
  rep_role: string;
  company_name: string;
  company_email?: string;
  br_number: string;
  office_address: string;
  contact_number: string;
  wallet_address: string;
  status: string;
}

const STEPS = [
  { id: "rg-details", label: "Business details", icon: Building2 },
  { id: "rg-signin", label: "Sign-in details", icon: KeyRound },
  { id: "rg-documents", label: "Documents", icon: FileText },
  { id: "rg-wallet", label: "Cardano wallet", icon: Wallet },
] as const;

/**
 * Same light-blue wash as the company dashboard, sized to sit between the site navbar and footer.
 * `overflow-clip`, not `overflow-hidden`: hidden boxes can still be scrolled by scrollIntoView and
 * focus, which would drag the blurred blobs' overflow into view and push the page content up.
 */
function Backdrop({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex-1 overflow-clip bg-linear-to-br from-[#f5f9ff] via-[#eaf2fc] to-[#dce9fa] text-slate-900">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 -z-10 size-[34rem] rounded-full bg-sky-300/30 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-32 -z-10 size-[30rem] rounded-full bg-robin-blue/15 blur-3xl" />
      {children}
    </div>
  );
}

export default function RegisterCompanyPage() {
  // 1. Company & Representative Basic Details
  const [companyName, setCompanyName] = useState("");
  const [brNumber, setBrNumber] = useState("");
  const [officeAddress, setOfficeAddress] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [repName, setRepName] = useState("");
  const [repRole, setRepRole] = useState("");

  // 2. Account Credentials (Username & Password)
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // 3. Documents (BR / ROC & Authorization/KYC)
  const [brFile, setBrFile] = useState<File | null>(null);
  const [repLetterFile, setRepLetterFile] = useState<File | null>(null);

  // 4. Lace Wallet Connect State
  const [connected, setConnected] = useState(false);
  const [connectingWallet, setConnectingWallet] = useState(false);
  const [walletAddress, setWalletAddress] = useState("");

  // 5. Submission & Status States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState<"Draft" | "Pending">("Draft");
  const [submittedData, setSubmittedData] = useState<SubmittedApplication | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Bring a new error into view: it sits next to the submit button, which may be off-screen.
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!errorMsg || !errorRef.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    errorRef.current.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, [errorMsg]);

  // The success screen replaces the form, so start it from the top instead of mid-page.
  const seenStatus = useRef(applicationStatus);
  useEffect(() => {
    if (seenStatus.current === applicationStatus) return;
    seenStatus.current = applicationStatus;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, [applicationStatus]);

  const handleConnectWallet = async () => {
    setErrorMsg("");
    setConnectingWallet(true);
    try {
      const cardanoObj =
        typeof window !== "undefined"
          ? (window as unknown as { cardano?: { lace?: LaceProvider } }).cardano
          : undefined;

      if (!cardanoObj?.lace) {
        setErrorMsg(
          "Lace Wallet extension not detected. Please install and unlock Lace in your browser, then refresh."
        );
        return;
      }

      const api = await cardanoObj.lace.enable();
      const usedAddresses = await api.getUsedAddresses();
      const unusedAddresses = await api.getUnusedAddresses();
      const changeAddress = await api.getChangeAddress();
      const address = usedAddresses[0] || unusedAddresses[0] || changeAddress;

      if (!address) {
        setErrorMsg("Could not retrieve a wallet address from Lace.");
        return;
      }

      setWalletAddress(address);
      setConnected(true);
    } catch (err: unknown) {
      setErrorMsg("Failed to connect Lace Wallet. Connection was rejected or wallet is locked.");
      console.error(err);
    } finally {
      setConnectingWallet(false);
    }
  };

  const uploadFileToSupabase = async (file: File, folder: string) =>
    uploadDocument(file, folder as UploadPurpose);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(cleanUsername)) {
      setErrorMsg(
        "Username must be 3-30 characters and contain only letters, numbers, dots, underscores, or hyphens."
      );
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("New password and confirm password do not match.");
      return;
    }

    if (!brFile) {
      setErrorMsg("Please upload your Company BR / ROC certificate.");
      return;
    }

    if (!connected || !walletAddress) {
      setErrorMsg("Please connect your Cardano Lace Wallet before submitting.");
      return;
    }

    setIsSubmitting(true);

    try {
      const emailRes = await fetch("/api/auth/check-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: companyEmail }),
      });
      if (!emailRes.ok) {
        const emailJson = await emailRes.json().catch(() => ({}));
        setErrorMsg(emailJson.error ?? "That email can't be used for a company account.");
        return;
      }

      const brDocUrl = await uploadFileToSupabase(brFile, "br-docs");
      const repLetterUrl = repLetterFile
        ? await uploadFileToSupabase(repLetterFile, "letters")
        : brDocUrl;

      const regRes = await fetch("/api/auth/register-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountType: "company",
          companyName: companyName.trim(),
          brNumber: brNumber.trim(),
          officeAddress: officeAddress.trim(),
          contactNumber: contactNumber.trim(),
          email: companyEmail.trim().toLowerCase(),
          repName: repName.trim(),
          repRole: repRole.trim() || "Authorized Representative",
          username: cleanUsername,
          password,
          confirmPassword,
          brDocUrl,
          repLetterUrl,
          walletAddress,
        }),
      });

      const regData = await regRes.json().catch(() => ({}));
      if (!regRes.ok) {
        throw new Error(regData.error ?? "Failed to complete company registration.");
      }

      setSubmittedData(regData.application as SubmittedApplication);
      setApplicationStatus("Pending");
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred";
      setErrorMsg(`Failed to submit application: ${errorMessage}`);
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Success screen
  // ---------------------------------------------------------------------------
  if (applicationStatus === "Pending" && submittedData) {
    const details: { label: string; value: string }[] = [
      { label: "Legal company name", value: submittedData.company_name },
      { label: "BR / ROC number", value: submittedData.br_number },
      { label: "Login username", value: submittedData.username || username },
      { label: "Company email", value: submittedData.company_email || submittedData.rep_email },
      { label: "Registered office", value: submittedData.office_address || officeAddress },
      { label: "Contact number", value: submittedData.contact_number || contactNumber },
      { label: "Contact person", value: `${submittedData.rep_name} (${submittedData.rep_role})` },
    ];

    return (
      <Backdrop>
        <div className="mx-auto flex min-h-[calc(100vh-6rem)] w-full max-w-2xl items-center px-4 py-10 sm:px-6">
          <section className="ai-card ai-pop-in w-full p-6 sm:p-8">
            <div className="text-center">
              <SuccessBadge />
              <div className="mt-5 flex justify-center">
                <StatusPill tone="wait">Status: {submittedData.status}</StatusPill>
              </div>
              <h1 className="ai-gradient-text mt-3 text-3xl font-bold tracking-tight">Company account created</h1>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                Robin&apos;s team will verify your BR / ROC document. Until then your status stays Pending, and you
                can sign in with your username and password at any time.
              </p>
            </div>

            <dl className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {details.map((d, i) => (
                <div
                  key={d.label}
                  className="st-tile vf-row min-w-0"
                  style={{ "--i": i } as React.CSSProperties}
                >
                  <dt className="text-xs font-medium text-slate-500">{d.label}</dt>
                  <dd className="mt-0.5 break-words text-sm font-semibold text-robin-navy">{d.value}</dd>
                </div>
              ))}
              <div
                className="st-tile vf-row min-w-0 sm:col-span-2"
                style={{ "--i": details.length } as React.CSSProperties}
              >
                <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  Cardano wallet address
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <Check className="size-3.5" strokeWidth={3} aria-hidden /> Lace connected
                  </span>
                </dt>
                <dd className="mt-1 break-all font-mono text-xs text-robin-navy">{submittedData.wallet_address}</dd>
              </div>
            </dl>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                className={cn(AI_OUTLINE, "flex-1")}
                onClick={() => {
                  setApplicationStatus("Draft");
                  setSubmittedData(null);
                  setPassword("");
                  setConfirmPassword("");
                }}
              >
                Register another company
              </Button>
              <Link href="/login" className="ai-cta inline-flex flex-1 items-center justify-center px-6 text-sm">
                Go to company login
              </Link>
            </div>
          </section>
        </div>
      </Backdrop>
    );
  }

  // ---------------------------------------------------------------------------
  // Form
  // ---------------------------------------------------------------------------
  const usernameOk = /^[a-z0-9._-]{3,30}$/.test(username.trim().toLowerCase());
  const detailsDone = [companyName, brNumber, officeAddress, contactNumber, companyEmail, repName, repRole].every(
    (v) => v.trim().length > 0,
  );
  const signinDone = usernameOk && password.length >= 6 && password === confirmPassword;
  const documentsDone = brFile !== null;
  const walletDone = connected && walletAddress !== "";
  const stepDone = [detailsDone, signinDone, documentsDone, walletDone];
  const doneCount = stepDone.filter(Boolean).length;
  const activeStep = stepDone.indexOf(false);
  const progress = (doneCount / STEPS.length) * 100;

  return (
    <Backdrop>
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-1.5 rounded-full text-sm font-medium text-robin-navy transition-colors hover:text-robin-blue focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-robin-blue"
        >
          <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden />
          Back to Robin home
        </Link>

        <div className="mt-5">
          <PageHero
            icon={Building2}
            title="Register your company"
            subtitle="Create your Robin account in four steps. Robin's team checks your BR / ROC document before your company is marked as verified."
            actions={
              <div>
                <StatusPill tone="off">Status: Draft</StatusPill>
              </div>
            }
          />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start xl:grid-cols-[18rem_minmax(0,1fr)]">
          {/* progress */}
          <aside className="lg:sticky lg:top-24">
            <div className="ai-card anim-rise p-5" style={{ "--delay": "80ms" } as React.CSSProperties}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-sm font-semibold text-robin-navy">Your progress</h2>
                <p className="text-xs tabular-nums text-slate-500" aria-live="polite">
                  {doneCount} of {STEPS.length} done
                </p>
              </div>
              <div
                className="rg-bar mt-3"
                role="progressbar"
                aria-label="Registration progress"
                aria-valuemin={0}
                aria-valuemax={STEPS.length}
                aria-valuenow={doneCount}
              >
                <span style={{ width: `${progress}%` }} />
              </div>

              <ol className="mt-4 hidden space-y-1 lg:block">
                {STEPS.map((s, i) => {
                  const state = stepDone[i] ? "done" : i === activeStep ? "active" : "todo";
                  return (
                    <li key={s.id}>
                      <a href={`#${s.id}`} className="rg-step" data-state={state}>
                        <span className="rg-dot" aria-hidden>
                          {state === "done" ? (
                            <Check key="done" className="vf-check-pop size-3.5" strokeWidth={3} />
                          ) : (
                            i + 1
                          )}
                        </span>
                        <span className="truncate">{s.label}</span>
                        {state === "done" && <span className="sr-only">(complete)</span>}
                      </a>
                    </li>
                  );
                })}
              </ol>

              <p className="mt-4 hidden rounded-2xl bg-robin-navy/5 px-3 py-2.5 text-xs text-slate-600 lg:block">
                Already registered?{" "}
                <Link href="/login" className="font-semibold text-robin-blue hover:underline">
                  Sign in
                </Link>
              </p>
            </div>
          </aside>

          {/* form */}
          <form onSubmit={handleSubmit} className="min-w-0 space-y-5">
            <p className="text-sm text-slate-500">All fields are required unless marked optional.</p>

            {/* Step 1: Basic Business Details */}
            <div id="rg-details" className="scroll-mt-28">
              <StepCard
                n={1}
                title="Business details"
                description="Your legal company name, BR / ROC number, registered office, and who we should contact."
                done={detailsDone}
                delay={120}
              >
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field>
                      <Label htmlFor="companyName">Legal company name</Label>
                      <Input
                        id="companyName"
                        className={AI_FIELD}
                        placeholder="e.g. Areca Fountain (Pvt) Ltd"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        required
                      />
                    </Field>
                    <Field>
                      <Label htmlFor="brNumber">BR / ROC number</Label>
                      <Input
                        id="brNumber"
                        className={AI_FIELD}
                        placeholder="e.g. PV 00234567"
                        value={brNumber}
                        onChange={(e) => setBrNumber(e.target.value)}
                        required
                      />
                    </Field>
                  </div>

                  <Field>
                    <Label htmlFor="officeAddress">Registered office address</Label>
                    <Input
                      id="officeAddress"
                      className={AI_FIELD}
                      placeholder="e.g. No. 45, Galle Road, Colombo 03"
                      value={officeAddress}
                      onChange={(e) => setOfficeAddress(e.target.value)}
                      required
                    />
                  </Field>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field>
                      <Label htmlFor="contactNumber">Company contact number</Label>
                      <Input
                        id="contactNumber"
                        type="tel"
                        className={AI_FIELD}
                        placeholder="e.g. +94 11 234 5678"
                        value={contactNumber}
                        onChange={(e) => setContactNumber(e.target.value)}
                        required
                      />
                    </Field>
                    <Field>
                      <Label htmlFor="companyEmail">Company official email</Label>
                      <Input
                        id="companyEmail"
                        type="email"
                        className={AI_FIELD}
                        placeholder="company.official@gmail.com"
                        value={companyEmail}
                        onChange={(e) => setCompanyEmail(e.target.value)}
                        required
                      />
                    </Field>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field>
                      <Label htmlFor="repName">Primary contact / director name</Label>
                      <Input
                        id="repName"
                        className={AI_FIELD}
                        placeholder="e.g. Kasun Perera"
                        value={repName}
                        onChange={(e) => setRepName(e.target.value)}
                        required
                      />
                    </Field>
                    <Field>
                      <Label htmlFor="repRole">Designation / role</Label>
                      <Input
                        id="repRole"
                        className={AI_FIELD}
                        placeholder="e.g. Director / HR Manager"
                        value={repRole}
                        onChange={(e) => setRepRole(e.target.value)}
                        required
                      />
                    </Field>
                  </div>
                </div>
              </StepCard>
            </div>

            {/* Step 2: Account Login Credentials */}
            <div id="rg-signin" className="scroll-mt-28">
              <StepCard
                n={2}
                title="Sign-in details"
                description="Choose the username and password you will use to open your company dashboard."
                done={signinDone}
                delay={200}
              >
                <div className="space-y-4">
                  <Field>
                    <Label htmlFor="username">Username</Label>
                    <Input
                      id="username"
                      className={AI_FIELD}
                      placeholder="e.g. areca_fountain"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      autoComplete="username"
                      aria-describedby="username-hint"
                      aria-invalid={username.length > 0 && !usernameOk}
                      required
                    />
                    <p
                      id="username-hint"
                      className={cn(
                        "text-xs transition-colors duration-300",
                        username.length > 0 && !usernameOk ? "text-red-600" : "text-slate-500",
                      )}
                    >
                      3-30 characters. Use letters, numbers, dots, underscores, or hyphens.
                    </p>
                  </Field>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="space-y-3">
                      <PasswordField
                        id="password"
                        label="New password"
                        placeholder="Min 6 characters"
                        value={password}
                        onChange={setPassword}
                        autoComplete="new-password"
                        required
                      />
                      <StrengthMeter password={password} />
                    </div>
                    <div className="space-y-3">
                      <PasswordField
                        id="confirmPassword"
                        label="Confirm password"
                        placeholder="Re-enter password"
                        value={confirmPassword}
                        onChange={setConfirmPassword}
                        autoComplete="new-password"
                        required
                      />
                      <div className="min-h-5 text-xs" aria-live="polite">
                        {confirmPassword.length > 0 &&
                          (password === confirmPassword ? (
                            <p key="match" className="vf-fade flex items-center gap-1.5 font-medium text-emerald-700">
                              <Check className="vf-check-pop size-3.5" strokeWidth={3} aria-hidden />
                              Passwords match
                            </p>
                          ) : (
                            <p key="differ" className="vf-fade font-medium text-red-600">
                              Passwords don&apos;t match yet
                            </p>
                          ))}
                      </div>
                    </div>
                  </div>
                </div>
              </StepCard>
            </div>

            {/* Step 3: Submit BR / ROC */}
            <div id="rg-documents" className="scroll-mt-28">
              <StepCard
                n={3}
                title="Documents"
                description="Upload your BR / ROC certificate. Your status stays Pending until Robin's team verifies it."
                done={documentsDone}
                delay={280}
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FileDrop
                    id="brFile"
                    label="BR / ROC certificate"
                    hint="PDF, PNG or JPG, up to 4 MB"
                    file={brFile}
                    onChange={(f) => {
                      setBrFile(f);
                      if (f) setErrorMsg("");
                    }}
                    onInvalid={setErrorMsg}
                  />
                  <FileDrop
                    id="repLetter"
                    label="Supporting document or letter"
                    optional
                    hint="PDF, PNG or JPG, up to 4 MB"
                    file={repLetterFile}
                    onChange={(f) => {
                      setRepLetterFile(f);
                      if (f) setErrorMsg("");
                    }}
                    onInvalid={setErrorMsg}
                  />
                </div>
              </StepCard>
            </div>

            {/* Step 4: Connect Lace Wallet */}
            <div id="rg-wallet" className="scroll-mt-28">
              <StepCard
                n={4}
                title="Cardano wallet"
                description="Connect your Lace wallet to link your company's on-chain Cardano address. You need it to issue letters."
                done={walletDone}
                delay={360}
              >
                <Collapse open={!connected}>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3.5">
                      <span className="rg-wallet" aria-hidden>
                        <Image src="/logos/lace.svg" alt="" width={28} height={28} className="size-7" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-robin-navy">Lace wallet</p>
                        <p className="text-xs text-slate-500">Unlock the Lace extension, then approve the connection.</p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      disabled={connectingWallet}
                      onClick={handleConnectWallet}
                      className={cn("ai-cta ai-cta--sm w-full sm:w-auto", connectingWallet && "ai-cta--busy")}
                    >
                      {connectingWallet ? (
                        <span className="inline-flex items-center gap-2.5">
                          Waiting for Lace
                          <span className="inline-flex items-center gap-1" aria-hidden>
                            <span className="ai-dot" style={{ "--d": "0s" } as React.CSSProperties} />
                            <span className="ai-dot" style={{ "--d": "0.15s" } as React.CSSProperties} />
                            <span className="ai-dot" style={{ "--d": "0.3s" } as React.CSSProperties} />
                          </span>
                        </span>
                      ) : (
                        "Connect Lace wallet"
                      )}
                    </Button>
                  </div>
                </Collapse>

                <Collapse open={connected}>
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <StatusPill tone="ok">Lace wallet connected</StatusPill>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 rounded-full px-3 text-xs font-medium text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => {
                          setConnected(false);
                          setWalletAddress("");
                        }}
                      >
                        Disconnect
                      </Button>
                    </div>
                    <div className="st-tile min-w-0">
                      <p className="text-xs font-medium text-slate-500">Wallet address saved to your company profile</p>
                      <p className="mt-1 break-all font-mono text-xs text-robin-navy">{walletAddress}</p>
                    </div>
                  </div>
                </Collapse>
              </StepCard>
            </div>

            {errorMsg && (
              <div ref={errorRef} className="scroll-mt-28">
                <Notice key={errorMsg} tone="error">
                  {errorMsg}
                </Notice>
              </div>
            )}

            {/* Submit */}
            <div
              className="ai-card anim-rise flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
              style={{ "--delay": "440ms" } as React.CSSProperties}
            >
              <p className="max-w-md text-sm text-slate-600" aria-live="polite">
                {walletDone
                  ? "Ready when you are. You can sign in as soon as you submit."
                  : "Connect your Lace wallet to turn on submit."}
              </p>
              <Button
                type="submit"
                disabled={!connected || isSubmitting}
                className={cn("ai-cta w-full px-8 sm:w-auto", isSubmitting && "ai-cta--busy")}
              >
                {isSubmitting ? (
                  <span className="inline-flex items-center gap-2.5">
                    Creating your account
                    <span className="inline-flex items-center gap-1" aria-hidden>
                      <span className="ai-dot" style={{ "--d": "0s" } as React.CSSProperties} />
                      <span className="ai-dot" style={{ "--d": "0.15s" } as React.CSSProperties} />
                      <span className="ai-dot" style={{ "--d": "0.3s" } as React.CSSProperties} />
                    </span>
                  </span>
                ) : (
                  "Submit company registration"
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Backdrop>
  );
}
