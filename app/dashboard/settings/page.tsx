"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import WalletSetupCard from "@/components/dashboard/WalletSetupCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PrivateLettersPromo } from "@/components/dashboard/PrivateLettersCard";

interface Member {
  id: string;
  email: string;
  role: "secondary" | "team";
}

export default function DashboardSettingsPage() {
  const { me, authFetch } = useCompany();
  const [secondary, setSecondary] = useState<Member | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Password Change States
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const refreshMembers = useCallback(async () => {
    try {
      const res = await authFetch("/api/team", { action: "list" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not load settings.");
      setSecondary((data.members as Member[]).find((m) => m.role === "secondary") ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load settings.");
    }
  }, [authFetch]);

  useEffect(() => {
    let active = true;

    async function fetchInitial() {
      try {
        const res = await authFetch("/api/team", { action: "list" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(data.error ?? "Could not load settings.");
        setSecondary((data.members as Member[]).find((m) => m.role === "secondary") ?? null);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load settings.");
        }
      }
    }

    void fetchInitial();

    return () => {
      active = false;
    };
  }, [authFetch]);

  async function call(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const res = await authFetch("/api/team", body);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      await refreshMembers();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (await call({ action: "add", role: "secondary", email })) setEmail("");
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 6) {
      setPasswordFeedback({
        type: "error",
        text: "New password must be at least 6 characters long.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: "error",
        text: "New password and confirmation do not match.",
      });
      return;
    }

    setUpdatingPassword(true);
    try {
      if (currentPassword && me?.email) {
        const { error: verifyError } = await supabase.auth.signInWithPassword({
          email: me.email,
          password: currentPassword,
        });
        if (verifyError) {
          throw new Error("Current password is incorrect.");
        }
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateError) throw updateError;

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback({
        type: "success",
        text: "Password updated successfully.",
      });
    } catch (err) {
      setPasswordFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update password.",
      });
    } finally {
      setUpdatingPassword(false);
    }
  }

  if (!me) return null;
  const isPrimary = me.role === "primary";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Account Settings</h1>
        <p className="mt-1 text-slate-600">Only the primary and secondary accounts can see this page.</p>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Primary account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div>
            <p className="text-slate-500">Company</p>
            <p className="font-medium text-slate-900">{me.company.name}</p>
          </div>
          <div>
            <p className="text-slate-500">Primary email</p>
            <p className="break-all font-medium text-slate-900">{me.company.primaryEmail}</p>
          </div>
          <WalletSetupCard />
        </CardContent>
      </Card>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Change Password</CardTitle>
          <CardDescription>
            Update the password for your company login ({me.email}).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
            <div className="space-y-1.5">
              <Label htmlFor="compCurrentPass">
                Current Password{" "}
                <span className="text-xs font-normal text-slate-400">
                  (leave blank if setting a password for the first time)
                </span>
              </Label>
              <Input
                id="compCurrentPass"
                type="password"
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="compNewPass">New Password *</Label>
                <Input
                  id="compNewPass"
                  type="password"
                  placeholder="Min 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="compConfPass">Confirm New Password *</Label>
                <Input
                  id="compConfPass"
                  type="password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            {passwordFeedback && (
              <p
                className={`rounded-lg border px-4 py-2.5 text-sm ${
                  passwordFeedback.type === "success"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-red-300 bg-red-50 text-red-800"
                }`}
              >
                {passwordFeedback.text}
              </p>
            )}

            <Button
              type="submit"
              disabled={updatingPassword}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {updatingPassword ? "Updating Password..." : "Update Password"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <PrivateLettersPromo variant="settings" />

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Secondary Gmail account</CardTitle>
          <CardDescription>
            A backup Google account with the same access as the primary one. Only one is allowed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {secondary ? (
            <div className="flex items-center justify-between gap-3">
              <span className="break-all text-sm text-slate-900">{secondary.email}</span>
              {isPrimary && (
                <Button size="sm" variant="destructive" disabled={busy} onClick={() => void call({ action: "remove", id: secondary.id })}>
                  Remove
                </Button>
              )}
            </div>
          ) : isPrimary ? (
            <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3">
              <div className="min-w-60 flex-1 space-y-1.5">
                <Label htmlFor="secondary">Gmail address</Label>
                <Input id="secondary" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="backup@gmail.com" required />
              </div>
              <Button type="submit" disabled={busy} className="bg-indigo-600 hover:bg-indigo-700">
                {busy ? "Adding…" : "Add"}
              </Button>
            </form>
          ) : (
            <p className="text-sm text-slate-500">No secondary account set.</p>
          )}
          {error && (
            <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
              {error}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}