"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { useCompany, type Me } from "@/components/dashboard/CompanyProvider";
import WalletSetupCard from "@/components/dashboard/WalletSetupCard";
import { uploadDocument } from "@/lib/documents-client";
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

function CompanyProfileSection({
  me,
  refresh,
  authFetch,
  signOut,
}: {
  me: Me;
  refresh: () => Promise<void>;
  authFetch: (path: string, body?: unknown) => Promise<Response>;
  signOut: () => Promise<void>;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);

  const [companyName, setCompanyName] = useState(me.company.name || "");
  const [brNumber, setBrNumber] = useState(me.company.brNumber || "");
  const [primaryEmail, setPrimaryEmail] = useState(me.company.primaryEmail || "");
  const [officeAddress, setOfficeAddress] = useState(me.company.officeAddress || "");
  const [contactNumber, setContactNumber] = useState(me.company.contactNumber || "");
  const [brFile, setBrFile] = useState<File | null>(null);

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isVerified = me.company.verified;
  const isPrimary = me.role === "primary";

  function handleStartEditClick() {
    setProfileFeedback(null);
    setShowWarningModal(true);
  }

  function handleAcceptWarning() {
    setShowWarningModal(false);
    setIsEditing(true);
  }

  function handleCancelEdit() {
    setCompanyName(me.company.name || "");
    setBrNumber(me.company.brNumber || "");
    setPrimaryEmail(me.company.primaryEmail || "");
    setOfficeAddress(me.company.officeAddress || "");
    setContactNumber(me.company.contactNumber || "");
    setBrFile(null);
    setProfileFeedback(null);
    setIsEditing(false);
  }

  async function handleSaveCompanyProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileFeedback(null);

    try {
      let brDocumentUrl = "";
      if (brFile) {
        brDocumentUrl = await uploadDocument(brFile, "br-docs");
      }

      const res = await authFetch("/api/company/profile", {
        companyName,
        brNumber,
        primaryEmail,
        officeAddress,
        contactNumber,
        brDocumentUrl,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not update company details.");

      setIsEditing(false);
      setBrFile(null);

      if (data.emailChanged && isPrimary) {
        setProfileFeedback({
          type: "success",
          text: "Company profile updated & status set to Pending. Because you changed the Primary Login Email, you will be signed out to log in with the new email...",
        });
        setTimeout(() => {
          void signOut();
        }, 2200);
        return;
      }

      await refresh();
      setProfileFeedback({
        type: "success",
        text: "Company profile updated. Your verification status is now Pending until Robin's Admin team reviews the updated details.",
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
    <>
      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <CardTitle className="text-lg">Company Business Profile</CardTitle>
                <Badge
                  className={
                    isVerified
                      ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                      : me.company.status === "Rejected"
                      ? "bg-red-100 text-red-800 border-red-300"
                      : "bg-amber-100 text-amber-800 border-amber-300"
                  }
                >
                  {me.company.status}
                </Badge>
              </div>
              <CardDescription>
                {isEditing
                  ? "Edit mode unlocked. Saving these changes will set your verification status to Pending for admin re-verification."
                  : "Official legal business details registered on Robin. Click Edit Business Profile to update details or upload a new BR."}
              </CardDescription>
            </div>

            {!isEditing && (
              <Button
                type="button"
                variant="outline"
                onClick={handleStartEditClick}
                className="shrink-0 border-indigo-200 text-indigo-700 hover:bg-indigo-50 hover:text-indigo-800 font-medium"
              >
                Edit Business Profile
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {isEditing && (
            <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-900">
              <strong>Re-Verification Notice:</strong> Once you save these edits, your company verification status will change to{" "}
              <strong>Pending</strong> until Robin&apos;s Admin team verifies the updated details and BR document.
            </div>
          )}

          <form onSubmit={handleSaveCompanyProfile} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="settingsCompanyName">Legal Company Name *</Label>
                <Input
                  id="settingsCompanyName"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  disabled={!isEditing || savingProfile}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="settingsBrNumber">BR / ROC Number *</Label>
                <Input
                  id="settingsBrNumber"
                  value={brNumber}
                  onChange={(e) => setBrNumber(e.target.value)}
                  disabled={!isEditing || savingProfile}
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
                disabled={!isEditing || savingProfile}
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
                  disabled={!isEditing || savingProfile}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="settingsPrimaryEmail">Primary Login Email *</Label>
                <Input
                  id="settingsPrimaryEmail"
                  type="email"
                  value={primaryEmail}
                  onChange={(e) => setPrimaryEmail(e.target.value)}
                  disabled={!isEditing || savingProfile}
                  required
                />
              </div>
            </div>

            {isEditing && (
              <div className="space-y-1.5 pt-1">
                <Label htmlFor="settingsBrFile">
                  Upload Business Registration (BR / ROC) Document (PDF / Image)
                </Label>
                <Input
                  id="settingsBrFile"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  disabled={savingProfile}
                  onChange={(e) => setBrFile(e.target.files?.[0] || null)}
                />
                <p className="text-xs text-slate-500">
                  Upload your updated BR certificate for admin verification (leave empty only if keeping the previously uploaded BR).
                </p>
              </div>
            )}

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

            {isEditing && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  type="submit"
                  disabled={savingProfile}
                  className="bg-indigo-600 hover:bg-indigo-700"
                >
                  {savingProfile ? "Saving & Submitting for Review..." : "Save & Submit for Verification"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={savingProfile}
                  onClick={handleCancelEdit}
                >
                  Cancel
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Re-Verification Warning Modal */}
      {showWarningModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-amber-200">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-lg shrink-0">
                !
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-slate-900">
                  Re-Verification Required Warning
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  If you edit your company profile details (Legal Company Name, BR Number, Primary Login Email, Address, or Contact),{" "}
                  <strong>
                    your company account will need to be verified again, and your verification status will change to Pending.
                  </strong>
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  You will also be able to upload an updated Business Registration (BR) document for Robin&apos;s Admin team to review.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowWarningModal(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="bg-amber-600 hover:bg-amber-700 text-white"
                onClick={handleAcceptWarning}
              >
                OK, Proceed to Edit
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function DashboardSettingsPage() {
  const { me, refresh, authFetch, signOut } = useCompany();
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

      {/* Company Legal & Contact Details Card with Warning-Gated Edit */}
      <CompanyProfileSection
        key={`${me.company.id}-${me.company.name}-${me.company.brNumber}-${me.company.primaryEmail}-${me.company.officeAddress}-${me.company.contactNumber}-${me.company.status}`}
        me={me}
        refresh={refresh}
        authFetch={authFetch}
        signOut={signOut}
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