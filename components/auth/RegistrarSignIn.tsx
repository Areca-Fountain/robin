"use client";

// The signed-out view of /registrar. Once a session exists, app/registrar/page.tsx swaps in the
// portal; components/auth/RoleGate.tsx keeps other roles out. A first-time Google login here
// becomes a registrar (see app/registrar/layout.tsx).

import { useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowBigUpDash, ArrowLeft, Check, LogIn, Mail, UserRound } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { fetchAccount } from "@/lib/client-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import LoginShowcase from "@/components/auth/LoginShowcase";
import { AI_FIELD, AI_OUTLINE, Field, Notice } from "@/components/dashboard/ai-ui";
import { PasswordField } from "@/components/dashboard/settings-ui";
import { cn } from "@/lib/utils";
import "@/components/auth/login.css";
import { InlineSpinner } from "@/components/loaders";

const rise = (ms: number) => ({ "--delay": `${ms}ms` }) as React.CSSProperties;

export default function RegistrarSignIn() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState("");
  /** Counts failed tries so the error shakes again even when the text is the same */
  const [attempt, setAttempt] = useState(0);

  function fail(message: string) {
    setError(message);
    setAttempt((n) => n + 1);
  }

  async function handleUsernameLogin(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const lookupRes = await fetch("/api/auth/login-username", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), expectedRole: "registrar" }),
      });
      const lookupData = await lookupRes.json().catch(() => ({}));
      if (!lookupRes.ok) {
        throw new Error(lookupData.error ?? "Invalid username or password.");
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: lookupData.email,
        password,
      });
      if (signInError) {
        throw new Error("Invalid username or password.");
      }

      const account = await fetchAccount();
      if (!account || account.role !== "registrar") {
        await supabase.auth.signOut();
        throw new Error(account?.conflict ?? "This account is not registered as a valid Registrar.");
      }
      setSignedIn(true);
    } catch (err: unknown) {
      fail(err instanceof Error ? err.message : "Could not log in.");
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setGoogleBusy(true);
    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/registrar` },
    });
    if (signInError) {
      fail(signInError.message);
      setGoogleBusy(false);
    }
  }

  function trackCapsLock(e: KeyboardEvent) {
    setCapsLock(e.getModifierState?.("CapsLock") ?? false);
  }

  const locked = busy || googleBusy;

  return (
    // overflow-clip (not hidden), so focus can't scroll the blurred blobs into view
    <div className="relative isolate flex flex-1 flex-col overflow-clip bg-linear-to-br from-[#f5f9ff] via-[#eaf2fc] to-[#dce9fa] text-slate-900">
      <div aria-hidden className="cl-blob pointer-events-none absolute -right-40 -top-40 -z-10 size-[34rem] rounded-full bg-sky-300/30 blur-3xl" />
      <div aria-hidden className="cl-blob cl-blob--b pointer-events-none absolute -bottom-48 -left-32 -z-10 size-[30rem] rounded-full bg-robin-blue/15 blur-3xl" />

      <main className="mx-auto flex min-h-[calc(100svh-6rem)] w-full max-w-5xl flex-col justify-center px-4 py-8 sm:px-6">
        <Link
          href="/"
          className="group mb-4 inline-flex items-center gap-1.5 self-start rounded-full text-sm font-medium text-robin-navy transition-colors hover:text-robin-blue focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-robin-blue"
        >
          <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden />
          Back to Robin home
        </Link>

        <div className="ai-card ai-pop-in grid overflow-hidden p-2 lg:grid-cols-[1fr_1.05fr]">
          <div className="order-2 grid lg:order-1">
            <LoginShowcase
              title="Bring companies onto Robin"
              text="Log in to register companies and track each submission."
            />
          </div>

          <section aria-labelledby="registrarTitle" className="order-1 flex flex-col justify-center px-4 py-7 sm:px-10 lg:order-2 lg:py-10">
            <div className="anim-rise" style={rise(100)}>
              <h1 id="registrarTitle" className="ai-gradient-text text-3xl font-bold tracking-tight">
                Registrar login
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">Use your registrar username and password.</p>
            </div>

            <form onSubmit={handleUsernameLogin} className="mt-7">
              <fieldset disabled={locked} className="min-w-0 space-y-4">
                <div className="anim-rise" style={rise(180)}>
                  <Field>
                    <Label htmlFor="regLoginUsername">Username</Label>
                    <div className="cl-input relative">
                      <Input
                        id="regLoginUsername"
                        className={cn(AI_FIELD, "pr-12")}
                        placeholder="Enter your registrar username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        autoComplete="username"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                      />
                      <UserRound className="cl-input__icon" aria-hidden />
                    </div>
                  </Field>
                </div>

                <div className="anim-rise" style={rise(260)} onKeyDown={trackCapsLock} onKeyUp={trackCapsLock}>
                  <PasswordField
                    id="regLoginPassword"
                    label="Password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={setPassword}
                    autoComplete="current-password"
                    required
                  />
                  {capsLock && (
                    <p className="vf-fade mt-1.5 flex items-center gap-1.5 text-xs font-medium text-amber-700" role="status">
                      <ArrowBigUpDash className="size-4" aria-hidden />
                      Caps Lock is on
                    </p>
                  )}
                </div>

                <div className="anim-rise pt-1" style={rise(340)}>
                  <Button
                    type="submit"
                    size="lg"
                    className={cn(
                      "ai-cta w-full gap-2",
                      busy && !signedIn && "ai-cta--busy",
                      signedIn && "ai-cta--go !opacity-100 !filter-none",
                    )}
                  >
                    {signedIn ? (
                      <>
                        <Check key="ok" className="vf-check-pop size-4" strokeWidth={3} aria-hidden />
                        Logged in. Opening portal…
                      </>
                    ) : busy ? (
                      <>
                        <InlineSpinner className="size-4" />
                        Logging in…
                      </>
                    ) : (
                      <>
                        <LogIn className="size-4" aria-hidden />
                        Login
                      </>
                    )}
                  </Button>
                </div>
              </fieldset>
            </form>

            {error && (
              <div key={attempt} className="cl-shake mt-4">
                <Notice tone="error">{error}</Notice>
              </div>
            )}

            <div className="anim-rise" style={rise(420)}>
              <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                <span className="h-px flex-1 bg-robin-navy/10" />
                or
                <span className="h-px flex-1 bg-robin-navy/10" />
              </div>

              <Button
                type="button"
                variant="outline"
                size="lg"
                className={cn(AI_OUTLINE, "h-11 w-full gap-2 bg-white transition-all duration-300 hover:-translate-y-0.5")}
                onClick={() => void handleGoogle()}
                disabled={locked}
              >
                {googleBusy ? (
                  <InlineSpinner className="size-4" />
                ) : (
                  <Mail className="size-4 text-robin-blue" aria-hidden />
                )}
                {googleBusy ? "Opening Google…" : "Continue with Google"}
              </Button>
              <p className="mt-2 text-center text-xs text-slate-500">
                A new Google account used here is set up as a registrar.
              </p>

              <p className="mt-6 rounded-2xl bg-robin-navy/5 px-4 py-3 text-center text-sm text-slate-600">
                New registrar?{" "}
                <Link href="/become-registrar" className="font-semibold text-robin-blue underline-offset-4 hover:underline">
                  Create an account
                </Link>
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
