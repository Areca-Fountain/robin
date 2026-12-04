"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Building2, KeyRound, Mail, Pencil, Save, Settings, ShieldAlert, Trash2, UserPlus, Wallet } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useCompany, type Me } from "@/components/dashboard/CompanyProvider";
import WalletSetupCard from "@/components/dashboard/WalletSetupCard";
import { uploadDocument } from "@/lib/documents-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PrivateLettersPromo } from "@/components/dashboard/PrivateLettersCard";
import {
  AI_FIELD,
  AI_OUTLINE,
  Field,
  Notice,
  PageHero,
  StatusPill,
  Thinking,
} from "@/components/dashboard/ai-ui";
import {
  Collapse,
  InfoTile,
  Modal,
  PasswordField,
  SettingsSection,
  StrengthMeter,
} from "@/components/dashboard/settings-ui";
import { cn } from "@/lib/utils";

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

  const statusTone = isVerified ? "ok" : me.company.status === "Rejected" ? "bad" : "wait";
  const lock = cn(AI_FIELD, !isEditing && "st-locked");
  const locked = !isEditing || savingProfile;

  return (
    <>
      <SettingsSection
        icon={Building2}
        title="Company Business Profile"
        badge={<StatusPill tone={statusTone}>{me.company.status}</StatusPill>}
        description={
          isEditing
            ? "Edit mode unlocked. Saving these changes will set your verification status to Pending for admin re-verification."
            : "Official legal business details registered on Robin. Click Edit Business Profile to update details or upload a new BR."
        }
        delay={90}
        className={isEditing ? "st-unlock" : undefined}
        action={
          !isEditing && (
            <Button type="button" variant="outline" onClick={handleStartEditClick} className={AI_OUTLINE}>
              <Pencil className="size-4" aria-hidden />
              Edit Business Profile
            </Button>
          )
        }
      >
        <Collapse open={isEditing}>
          <div className="pb-5">
            <Notice tone="warn">
              <strong>Re-Verification Notice:</strong> Once you save these edits, your company verification status
              will change to <strong>Pending</strong> until Robin&apos;s Admin team verifies the updated details and
              BR document.
            </Notice>
          </div>
        </Collapse>

        <form onSubmit={handleSaveCompanyProfile} className="space-y-4">
          <fieldset disabled={savingProfile} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field>
                <Label htmlFor="settingsCompanyName">Legal Company Name *</Label>
                <Input
                  id="settingsCompanyName"
                  className={lock}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  disabled={locked}
                  required
                />
              </Field>
              <Field>
                <Label htmlFor="settingsBrNumber">BR / ROC Number *</Label>
                <Input
                  id="settingsBrNumber"
                  className={lock}
                  value={brNumber}
                  onChange={(e) => setBrNumber(e.target.value)}
                  disabled={locked}
                  required
                />
              </Field>
            </div>

            <Field>
              <Label htmlFor="settingsOfficeAddress">Registered Office Address *</Label>
              <Input
                id="settingsOfficeAddress"
                className={lock}
                placeholder="e.g. No. 45, Galle Road, Colombo 03"
                value={officeAddress}
                onChange={(e) => setOfficeAddress(e.target.value)}
                disabled={locked}
                required
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field>
                <Label htmlFor="settingsContactNumber">Company Contact Number *</Label>
                <Input
                  id="settingsContactNumber"
                  type="tel"
                  className={lock}
                  placeholder="e.g. +94 11 234 5678"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  disabled={locked}
                  required
                />
              </Field>
              <Field>
                <Label htmlFor="settingsPrimaryEmail">Primary Login Email *</Label>
                <Input
                  id="settingsPrimaryEmail"
                  type="email"
                  className={lock}
                  value={primaryEmail}
                  onChange={(e) => setPrimaryEmail(e.target.value)}
                  disabled={locked}
                  required
                />
              </Field>
            </div>
          </fieldset>

          <Collapse open={isEditing}>
            <div className="px-1 pb-1 pt-1">
              <Field>
                <Label htmlFor="settingsBrFile">
                  Upload Business Registration (BR / ROC) Document (PDF / Image)
                </Label>
                <Input
                  id="settingsBrFile"
                  type="file"
                  className={cn(AI_FIELD, "st-file")}
                  accept=".pdf,.png,.jpg,.jpeg"
                  disabled={savingProfile}
                  onChange={(e) => setBrFile(e.target.files?.[0] || null)}
                />
                <p className="text-xs text-slate-500">
                  Upload your updated BR certificate for admin verification (leave empty only if keeping the
                  previously uploaded BR).
                </p>
              </Field>
            </div>
          </Collapse>

          {profileFeedback && (
            <Notice tone={profileFeedback.type === "success" ? "ok" : "error"}>{profileFeedback.text}</Notice>
          )}

          <Collapse open={isEditing}>
            <div className="p-1">
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="submit"
                  disabled={savingProfile}
                  className={`ai-cta ai-cta--go px-6 ${savingProfile ? "ai-cta--busy" : ""}`}
                >
                  {savingProfile ? (
                    <Thinking text="Saving & submitting for review" />
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      <Save className="size-4" aria-hidden />
                      Save &amp; Submit for Verification
                    </span>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={savingProfile}
                  onClick={handleCancelEdit}
                  className={AI_OUTLINE}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </Collapse>
        </form>
      </SettingsSection>

      {/* Re-Verification Warning Modal */}
      {showWarningModal && (
        <Modal
          icon={ShieldAlert}
          title="Re-Verification Required Warning"
          onClose={() => setShowWarningModal(false)}
          actions={
            <>
              <Button type="button" variant="outline" className={AI_OUTLINE} onClick={() => setShowWarningModal(false)}>
                Cancel
              </Button>
              <Button type="button" className="ai-cta ai-cta--sm" onClick={handleAcceptWarning}>
                OK, Proceed to Edit
              </Button>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-slate-600">
            If you edit your company profile details (Legal Company Name, BR Number, Primary Login Email, Address, or
            Contact),{" "}
            <strong className="text-robin-navy">
              your company account will need to be verified again, and your verification status will change to
              Pending.
            </strong>
          </p>
          <p className="text-xs leading-relaxed text-slate-500">
            You will also be able to upload an updated Business Registration (BR) document for Robin&apos;s Admin team
            to review.
          </p>
        </Modal>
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
      <PageHero
        icon={Settings}
        title="Account Settings"
        subtitle="Only the primary and secondary accounts can see this page."
      />

      {/* Company Legal & Contact Details Card with Warning-Gated Edit */}
      <CompanyProfileSection
        key={`${me.company.id}-${me.company.name}-${me.company.brNumber}-${me.company.primaryEmail}-${me.company.officeAddress}-${me.company.contactNumber}-${me.company.status}`}
        me={me}
        refresh={refresh}
        authFetch={authFetch}
        signOut={signOut}
      />

      <SettingsSection icon={Wallet} title="Primary account & Cardano Wallet" delay={180}>
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InfoTile label="Company" value={me.company.name} />
            <InfoTile label="Primary email" value={me.company.primaryEmail} />
          </div>
          <WalletSetupCard />
        </div>
      </SettingsSection>

      <SettingsSection
        icon={KeyRound}
        title="Change Password"
        description={`Update the password for your company login (${me.email}).`}
        delay={270}
      >
        <form onSubmit={handleChangePassword} className="max-w-xl space-y-4">
          <fieldset disabled={updatingPassword} className="space-y-4">
            <PasswordField
              id="compCurrentPass"
              label="Current Password"
              hint="(leave blank if setting a password for the first time)"
              placeholder="Enter current password"
              value={currentPassword}
              onChange={setCurrentPassword}
              autoComplete="current-password"
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <PasswordField
                id="compNewPass"
                label="New Password *"
                placeholder="Min 6 characters"
                value={newPassword}
                onChange={setNewPassword}
                autoComplete="new-password"
                required
              />
              <PasswordField
                id="compConfPass"
                label="Confirm New Password *"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
                required
              />
            </div>

            <StrengthMeter password={newPassword} />
          </fieldset>

          {passwordFeedback && (
            <Notice tone={passwordFeedback.type === "success" ? "ok" : "error"}>{passwordFeedback.text}</Notice>
          )}

          <Button
            type="submit"
            disabled={updatingPassword}
            className={`ai-cta px-6 ${updatingPassword ? "ai-cta--busy" : ""}`}
          >
            {updatingPassword ? (
              <Thinking text="Updating password" />
            ) : (
              <span className="inline-flex items-center gap-2">
                <KeyRound className="size-4" aria-hidden />
                Update Password
              </span>
            )}
          </Button>
        </form>
      </SettingsSection>

      <div className="anim-rise" style={{ "--delay": "360ms" } as React.CSSProperties}>
        <PrivateLettersPromo variant="settings" />
      </div>

      <SettingsSection
        icon={Mail}
        title="Secondary Gmail account"
        description="A backup Google account with the same access as the primary one. Only one is allowed."
        delay={450}
      >
        <div className="space-y-4">
          {secondary ? (
            <div className="api-row vf-fade flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-robin-navy/10 bg-white p-3 pr-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-linear-to-br from-robin-navy to-robin-blue text-sm font-bold text-white">
                  {secondary.email.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="break-all text-sm font-semibold text-robin-navy">{secondary.email}</p>
                  <div className="mt-1">
                    <StatusPill tone="ok">Backup active</StatusPill>
                  </div>
                </div>
              </div>
              {isPrimary && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void call({ action: "remove", id: secondary.id })}
                  className={`${AI_OUTLINE} border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700`}
                >
                  <Trash2 className="size-4" aria-hidden />
                  Remove
                </Button>
              )}
            </div>
          ) : isPrimary ? (
            <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3">
              <Field className="min-w-60 flex-1">
                <Label htmlFor="secondary">Gmail address</Label>
                <Input
                  id="secondary"
                  type="email"
                  className={AI_FIELD}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="backup@gmail.com"
                  required
                />
              </Field>
              <Button type="submit" disabled={busy} className={`ai-cta px-6 ${busy ? "ai-cta--busy" : ""}`}>
                {busy ? (
                  <Thinking text="Adding" />
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <UserPlus className="size-4" aria-hidden />
                    Add
                  </span>
                )}
              </Button>
            </form>
          ) : (
            <p className="text-sm text-slate-500">No secondary account set.</p>
          )}
          {error && <Notice tone="error">{error}</Notice>}
        </div>
      </SettingsSection>
    </div>
  );
}
