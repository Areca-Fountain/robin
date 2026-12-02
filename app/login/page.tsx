"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { fetchAccount } from "@/lib/client-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void fetchAccount()
      .then((account) => {
        if (!active || !account) return;
        if (account.role !== "none") {
          router.replace(account.home);
        } else {
          setError(
            account.conflict ??
              "This account isn't linked to any company. Sign in with your registered company username and password, or register your company first."
          );
        }
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Could not check your account.");
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleUsernameLogin(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const lookupRes = await fetch("/api/auth/login-username", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), expectedRole: "company" }),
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
      if (!account || account.role === "none") {
        await supabase.auth.signOut();
        throw new Error(
          account?.conflict ?? "This account is not linked to a valid company profile."
        );
      }

      router.replace(account.home);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setGoogleBusy(true);
    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/login` },
    });
    if (signInError) {
      setError(signInError.message);
      setGoogleBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <Card className="w-full max-w-md shadow-lg border-slate-200">
        <CardHeader className="text-center space-y-2">
          <CardTitle className="text-2xl font-bold text-slate-900">Company Login</CardTitle>
          <CardDescription>
            Sign in with your registered company username and password, or continue with your registered Google account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form onSubmit={handleUsernameLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="loginUsername">Username</Label>
              <Input
                id="loginUsername"
                placeholder="Enter your company username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                disabled={busy || googleBusy}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="loginPassword">Password</Label>
              <Input
                id="loginPassword"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={busy || googleBusy}
                required
              />
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full bg-indigo-600 hover:bg-indigo-700"
              disabled={busy || googleBusy}
            >
              {busy ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-slate-400">Or</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full"
            onClick={handleGoogle}
            disabled={busy || googleBusy}
          >
            {googleBusy ? "Opening Google…" : "Continue with Google"}
          </Button>

          {error && (
            <p
              className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
              role="alert"
            >
              {error}
            </p>
          )}

          {error && (
            <button
              type="button"
              className="w-full text-center text-xs text-slate-500 hover:text-slate-800"
              onClick={() => void supabase.auth.signOut().then(() => setError(""))}
            >
              Sign out and try another account
            </button>
          )}

          <p className="text-center text-sm text-slate-600">
            New company?{" "}
            <Link href="/register-company" className="text-indigo-700 hover:underline font-medium">
              Register here
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}