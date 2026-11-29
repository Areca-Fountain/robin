"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useCompany, type Me } from "@/components/dashboard/CompanyProvider";
import WalletSetupCard from "@/components/dashboard/WalletSetupCard";
import { Badge } from "@/components/ui/badge";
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

function CompanyProfileForm({
  me,
  refresh,
  authFetch,
}: {
  me: Me;
  refresh: () => Promise<void>;
  authFetch: (path: string, body?: unknown) => Promise<Response>;
}) {
  const [companyName, setCompanyName] = useState(me.company.name || "");
  const [brNumber, setBrNumber] = useState(me.company.brNumber || "");
  const [officeAddress, setOfficeAddress] = useState(me.company.officeAddress || "");
  const [contactNumber, setContactNumber] = useState(me.company.contactNumber || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isVerified = me.company.verified;
  const isRejected = me.company.status === "Rejected";

  async function handleSaveCompanyProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileFeedback(null);

    try {
      const res = await authFetch("/api/company/profile", {
        companyName,
        brNumber,
        officeAddress,
        contactNumber,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not update company details.");

      await refresh();
      setProfileFeedback({
        type: "success",
        text: "Company profile details updated successfully.",
      });
    } catch (err) {
      setProfileFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update company details.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg">Company Business Profile</CardTitle>
            <CardDescription>
              {isVerified
                ? "Your company is verified. You can update your registered office address and contact number anytime. Legal name and BR number are locked to preserve verification trust."
                : "Update your legal company details before admin verification is completed."}
            </CardDescription>
          </div>
          <Badge
            className={
              isVerified
                ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                : "bg-amber-100 text-amber-800 border-amber-300"
            }
          >
            {me.company.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSaveCompanyProfile} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="settingsCompanyName">
                Legal Company Name *{" "}
                {isVerified && <span className="text-xs text-slate-400">(Locked)</span>}
              </Label>
              <Input
                id="settingsCompanyName"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                disabled={isVerified || isRejected || savingProfile}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="settingsBrNumber">
                BR / ROC Number *{" "}
                {isVerified && <span className="text-xs text-slate-400">(Locked)</span>}
              </Label>
              <Input
                id="settingsBrNumber"
                value={brNumber}
                onChange={(e) => setBrNumber(e.target.value)}
                disabled={isVerified || isRejected || savingProfile}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settingsOfficeAddress">Registered Office Address *</Label>
            <Input
              id="settingsOfficeAddress"
              placeholder="e.g. No. 45, Galle Road, Colombo 03"
              value={officeAddress}
              onChange={(e) => setOfficeAddress(e.target.value)}
              disabled={isRejected || savingProfile}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="settingsContactNumber">Company Contact Number *</Label>
              <Input
                id="settingsContactNumber"
                type="tel"
                placeholder="e.g. +94 11 234 5678"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                disabled={isRejected || savingProfile}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Primary Login Email</Label>
              <Input value={me.company.primaryEmail} disabled />
            </div>
          </div>

          {profileFeedback && (
            <p
              className={`rounded-lg border px-4 py-2.5 text-sm ${
                profileFeedback.type === "success"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : "border-red-300 bg-red-50 text-red-800"
              }`}
            >
              {profileFeedback.text}
            </p>
          )}

          {!isRejected && (
            <Button
              type="submit"
              disabled={savingProfile}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {savingProfile ? "Saving Changes..." : "Save Company Details"}
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

export default function DashboardSettingsPage() {
  const { me, refresh, authFetch } = useCompany();
  const [secondary, setSecondary] = useState<Member | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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

  if (!me) return null;
  const isPrimary = me.role === "primary";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Account Settings</h1>
        <p className="mt-1 text-slate-600">Only the primary and secondary accounts can see this page.</p>
      </div>

      {/* Company Legal & Contact Details Card */}
      <CompanyProfileForm
        key={`${me.company.id}-${me.company.name}-${me.company.brNumber}-${me.company.officeAddress}-${me.company.contactNumber}-${me.company.status}`}
        me={me}
        refresh={refresh}
        authFetch={authFetch}
      />

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Primary account &amp; Cardano Wallet</CardTitle>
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