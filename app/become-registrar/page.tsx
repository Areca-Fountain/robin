"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ClipboardCheck, KeyRound, UserRound } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { fetchAccount } from "@/lib/client-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AI_FIELD, Field, Notice, PageHero, StatusPill, StepCard } from "@/components/dashboard/ai-ui";
import { PasswordField, StrengthMeter } from "@/components/dashboard/settings-ui";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "br-about", label: "About you", icon: UserRound },
  { id: "br-signin", label: "Sign-in details", icon: KeyRound },
] as const;

const DUTIES = [
  "Register companies on Robin and track each submission.",
  "Add your NIC or BR details in Profile Settings so Robin can verify you.",
  "Sign in any time with your username and password.",
];

/**
 * Same light-blue wash as the company dashboard and the company registration page.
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

export default function BecomeRegistrarPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  /** true once the account exists and we are taking the person to the portal */
  const [created, setCreated] = useState(false);

  // Someone who is already signed in as a registrar has no use for this form.
  useEffect(() => {
    let active = true;
    void fetchAccount()
      .then((account) => {
        if (active && account?.role === "registrar") router.replace(account.home);
      })
      .catch(() => {
        /* signed out or session check failed: the form is still the right thing to show */
      });
    return () => {
      active = false;
    };
  }, [router]);

  // Bring a new error into view: it sits next to the submit button, which may be off-screen.
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!errorMsg || !errorRef.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    errorRef.current.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, [errorMsg]);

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

    setIsSubmitting(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const regRes = await fetch("/api/auth/register-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountType: "registrar",
          fullName: fullName.trim(),
          email: cleanEmail,
          username: cleanUsername,
          password,
          confirmPassword,
        }),
      });
      const regData = await regRes.json().catch(() => ({}));
      if (!regRes.ok) {
        throw new Error(regData.error ?? "Failed to create registrar account.");
      }

      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (signInError || !signInData.user) {
        throw new Error("Account created, please sign in with your new username and password.");
      }

      setCreated(true);
      router.replace("/registrar");
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to register registrar account.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg("");
    setGoogleBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/registrar` },
    });
    if (error) {
      setErrorMsg(error.message);
      setGoogleBusy(false);
    }
  };

  const busy = isSubmitting || googleBusy || created;
  const usernameOk = /^[a-z0-9._-]{3,30}$/.test(username.trim().toLowerCase());
  const aboutDone = fullName.trim().length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const signinDone = usernameOk && password.length >= 6 && password === confirmPassword;
  const stepDone = [aboutDone, signinDone];
  const doneCount = stepDone.filter(Boolean).length;
  const activeStep = stepDone.indexOf(false);
  const progress = (doneCount / STEPS.length) * 100;

  const dots = (
    <span className="inline-flex items-center gap-1" aria-hidden>
      <span className="ai-dot" style={{ "--d": "0s" } as React.CSSProperties} />
      <span className="ai-dot" style={{ "--d": "0.15s" } as React.CSSProperties} />
      <span className="ai-dot" style={{ "--d": "0.3s" } as React.CSSProperties} />
    </span>
  );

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
            icon={ClipboardCheck}
            title="Become a registrar"
            subtitle="Create a registrar account to register companies on Robin. It takes two short steps, and you can finish your profile after you sign in."
            actions={
              <div>
                <StatusPill tone="off">Status: Draft</StatusPill>
              </div>
            }
          />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start xl:grid-cols-[18rem_minmax(0,1fr)]">
          {/* progress + what registrars do */}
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

              <div className="mt-4 hidden rounded-2xl bg-robin-navy/5 px-3.5 py-3 lg:block">
                <p className="text-xs font-semibold text-robin-navy">As a registrar you can</p>
                <ul className="mt-2 space-y-2">
                  {DUTIES.map((d) => (
                    <li key={d} className="flex gap-2 text-xs text-slate-600">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-robin-blue" strokeWidth={3} aria-hidden />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-4 hidden text-xs text-slate-600 lg:block">
                Already a registrar?{" "}
                <Link href="/registrar" className="font-semibold text-robin-blue hover:underline">
                  Sign in
                </Link>
              </p>
            </div>
          </aside>

          {/* form */}
          <form onSubmit={handleSubmit} className="min-w-0 space-y-5">
            <p className="text-sm text-slate-500">All fields are required.</p>

            <div id="br-about" className="scroll-mt-28">
              <StepCard
                n={1}
                title="About you"
                description="The name companies will see, and the email we use for your account."
                done={aboutDone}
                delay={120}
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Field>
                    <Label htmlFor="fullName">Full name or business name</Label>
                    <Input
                      id="fullName"
                      className={AI_FIELD}
                      placeholder="e.g. Nimal Perera"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      autoComplete="name"
                      disabled={busy}
                      required
                    />
                  </Field>
                  <Field>
                    <Label htmlFor="email">Email address</Label>
                    <Input
                      id="email"
                      type="email"
                      className={AI_FIELD}
                      placeholder="registrar@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      disabled={busy}
                      required
                    />
                  </Field>
                </div>
              </StepCard>
            </div>

            <div id="br-signin" className="scroll-mt-28">
              <StepCard
                n={2}
                title="Sign-in details"
                description="Choose the username and password you will use to open the registrar portal."
                done={signinDone}
                delay={200}
              >
                <div className="space-y-4">
                  <Field>
                    <Label htmlFor="username">Username</Label>
                    <Input
                      id="username"
                      className={AI_FIELD}
                      placeholder="e.g. nimal_registrar"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      autoComplete="username"
                      aria-describedby="br-username-hint"
                      aria-invalid={username.length > 0 && !usernameOk}
                      disabled={busy}
                      required
                    />
                    <p
                      id="br-username-hint"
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

            {errorMsg && (
              <div ref={errorRef} className="scroll-mt-28">
                <Notice key={errorMsg} tone="error">
                  {errorMsg}
                </Notice>
              </div>
            )}

            {/* Submit */}
            <div
              className="ai-card anim-rise space-y-4 p-5 sm:p-6"
              style={{ "--delay": "280ms" } as React.CSSProperties}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-md text-sm text-slate-600" aria-live="polite">
                  {created
                    ? "Account created. Opening the registrar portal."
                    : signinDone && aboutDone
                      ? "Ready when you are. You will be signed in right after."
                      : "Finish both steps to create your account."}
                </p>
                <Button
                  type="submit"
                  disabled={busy}
                  className={cn("ai-cta w-full px-8 sm:w-auto", (isSubmitting || created) && "ai-cta--busy")}
                >
                  {isSubmitting ? (
                    <span className="inline-flex items-center gap-2.5">
                      Creating your account
                      {dots}
                    </span>
                  ) : created ? (
                    <span className="inline-flex items-center gap-2.5">
                      Opening portal
                      {dots}
                    </span>
                  ) : (
                    "Create registrar account"
                  )}
                </Button>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-400" aria-hidden>
                <span className="h-px flex-1 bg-robin-navy/10" />
                or
                <span className="h-px flex-1 bg-robin-navy/10" />
              </div>

              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void handleGoogle()}
                className="h-10 w-full rounded-full border-robin-navy/20 px-5 text-robin-navy hover:bg-robin-blue/10"
              >
                {googleBusy ? "Opening Google…" : "Continue with Google"}
              </Button>

              <p className="text-center text-sm text-slate-600 lg:hidden">
                Already a registrar?{" "}
                <Link href="/registrar" className="font-semibold text-robin-blue hover:underline">
                  Sign in
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </Backdrop>
  );
}
