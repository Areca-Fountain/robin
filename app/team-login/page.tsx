"use client";

// Team members are saved by email only (company_members, added in Assign Team) and have no
// Robin username or password, so Google is their one way in. The server decides what the
// account is (POST /api/auth/session).

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Mail } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { fetchAccount, ROLE_LABEL, type AccountInfo } from "@/lib/client-auth";
import { Button } from "@/components/ui/button";
import LoginShowcase from "@/components/auth/LoginShowcase";
import { AI_OUTLINE, Notice } from "@/components/dashboard/ai-ui";
import { cn } from "@/lib/utils";
import "@/components/auth/login.css";
import { InlineSpinner } from "@/components/loaders";

const STEPS = [
  "Your company adds your Gmail address in Assign Team.",
  "You continue with that same Google account.",
  "You can manage formats and issue service letters.",
];

const rise = (ms: number) => ({ "--delay": `${ms}ms` }) as React.CSSProperties;

type Status = "checking" | "idle" | "opening" | "entering";

export default function TeamLoginPage() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("checking");
  const [error, setError] = useState("");
  /** Set when someone is signed in with an account that isn't on a company team */
  const [wrong, setWrong] = useState<AccountInfo | null>(null);

  useEffect(() => {
    let active = true;

    async function check() {
      // Google / Supabase report a cancelled or failed sign-in in the return URL
      const url = new URL(window.location.href);
      const returned =
        url.searchParams.get("error_description") ??
        new URLSearchParams(url.hash.slice(1)).get("error_description");

      try {
        const account = await fetchAccount();
        if (!active) return;
        if (account?.role === "company") {
          setStatus("entering");
          router.replace(account.home);
          return;
        }
        if (account) setWrong(account);
        else if (returned) setError(returned);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not check your account.");
      }
      setStatus("idle");
    }

    void check();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleGoogle() {
    setError("");
    setStatus("opening");
    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/team-login`,
        // always show the account chooser, so a shared browser can't pick the wrong person
        queryParams: { prompt: "select_account" },
      },
    });
    if (signInError) {
      setError(signInError.message);
      setStatus("idle");
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setWrong(null);
    setError("");
  }

  const busy = status !== "idle";
  const wrongMessage =
    wrong &&
    (wrong.conflict ??
      (wrong.role === "none"
        ? "This email isn't on a company team yet. Ask your company to add it in Assign Team, or sign in with another account."
        : `This is a ${ROLE_LABEL[wrong.role]} account, so it can't be used for team login.`));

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
              title="Your team, issuing letters together"
              text="Sign in to work in your company's Robin dashboard."
            />
          </div>

          <section aria-labelledby="teamLoginTitle" className="order-1 flex flex-col justify-center px-4 py-7 sm:px-10 lg:order-2 lg:py-10">
            <div className="anim-rise" style={rise(100)}>
              <h1 id="teamLoginTitle" className="ai-gradient-text text-3xl font-bold tracking-tight">
                Team login
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Use the Google account your company added. No Robin password needed.
              </p>
            </div>

            <ol className="mt-7 space-y-3">
              {STEPS.map((step, i) => (
                <li key={step} className="anim-rise flex items-center gap-3 text-sm text-slate-700" style={rise(180 + i * 90)}>
                  <span className="ai-num" aria-hidden>
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>

            <div className="anim-rise mt-7" style={rise(460)}>
              <Button
                type="button"
                size="lg"
                className={cn(
                  "ai-cta w-full gap-2",
                  (status === "checking" || status === "opening") && "ai-cta--busy",
                  status === "entering" && "ai-cta--go !opacity-100 !filter-none",
                )}
                onClick={() => void handleGoogle()}
                disabled={busy || wrong !== null}
              >
                {status === "entering" ? (
                  <Check key="ok" className="vf-check-pop size-4" strokeWidth={3} aria-hidden />
                ) : busy ? (
                  <InlineSpinner className="size-4" />
                ) : (
                  <Mail className="size-4" aria-hidden />
                )}
                <span role="status">
                  {status === "checking"
                    ? "Checking your account…"
                    : status === "opening"
                      ? "Opening Google…"
                      : status === "entering"
                        ? "Signed in. Opening dashboard…"
                        : "Continue with Google"}
                </span>
              </Button>
            </div>

            {error && (
              <div className="cl-shake mt-4">
                <Notice tone="error">{error}</Notice>
              </div>
            )}

            {wrong && (
              <div className="cl-shake mt-4 space-y-3">
                <Notice tone="warn">
                  <span className="block break-all font-semibold">{wrong.email}</span>
                  {wrongMessage}
                </Notice>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button type="button" variant="outline" className={cn(AI_OUTLINE, "flex-1 bg-white")} onClick={() => void handleSignOut()}>
                    Use another account
                  </Button>
                  {wrong.role !== "none" && (
                    <Link href={wrong.home} className="ai-cta inline-flex flex-1 items-center justify-center px-5 text-sm">
                      Go to my portal
                    </Link>
                  )}
                </div>
              </div>
            )}

            <p className="anim-rise mt-6 rounded-2xl bg-robin-navy/5 px-4 py-3 text-center text-sm text-slate-600" style={rise(540)}>
              Have a company username?{" "}
              <Link href="/login" className="font-semibold text-robin-blue underline-offset-4 hover:underline">
                Company login
              </Link>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
