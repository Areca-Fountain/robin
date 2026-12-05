"use client";

import { useState, type FormEvent } from "react";
import { KeyRound, Lock, Settings, Trash2, UserRound } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AI_FIELD, AI_OUTLINE, Field, Notice, PageHero, Thinking } from "@/components/dashboard/ai-ui";
import { Collapse, InfoTile, PasswordField, SettingsSection, StrengthMeter } from "@/components/dashboard/settings-ui";
import { cn } from "@/lib/utils";
import type { RegistrarCtx } from "@/components/registrar/types";

export default function ProfileSettings({ ctx, signOutLocal }: { ctx: RegistrarCtx; signOutLocal: () => void }) {
  const { user, profile, setProfile, setApplications, notify } = ctx;

  const [savingProfile, setSavingProfile] = useState(false);
  const [glow, setGlow] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const [showDelete, setShowDelete] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  async function handleSaveProfileSettings(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    notify(null);

    try {
      const { error } = await supabase.from("registrar_profiles").upsert(
        {
          user_id: user.id,
          email: user.email || profile.email || "",
          username: profile.username || null,
          registrar_type: profile.registrar_type,
          full_name: profile.full_name,
          private_address: profile.private_address,
          contact_number: profile.contact_number,
          nic_or_br_number: profile.nic_or_br_number,
          verification_doc_url: profile.verification_doc_url,
          verification_status: profile.verification_status,
          subscription_plan: profile.subscription_plan,
          subscription_status: profile.subscription_status,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
      if (error) throw error;
      setGlow(true);
      setTimeout(() => setGlow(false), 1300);
      notify({ type: "success", text: "Private profile settings saved successfully." });
    } catch (err: unknown) {
      notify({ type: "error", text: err instanceof Error ? err.message : "Failed to save profile settings" });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordError("");
    if (newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    setUpdatingPassword(true);
    notify(null);
    try {
      if (currentPassword && user.email) {
        const { error: verifyError } = await supabase.auth.signInWithPassword({
          email: user.email,
          password: currentPassword,
        });
        if (verifyError) throw new Error("Current password is incorrect.");
      }

      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      notify({ type: "success", text: "Account password updated successfully." });
    } catch (err: unknown) {
      setPasswordError(err instanceof Error ? err.message : "Failed to update password.");
    } finally {
      setUpdatingPassword(false);
    }
  }

  async function handleDeleteRegistrarAccount() {
    if (deleteConfirmText !== "DELETE") {
      notify({ type: "error", text: 'Please type "DELETE" in the confirmation box to delete your registrar account.' });
      return;
    }

    setDeletingAccount(true);
    notify(null);
    try {
      await supabase
        .from("company_applications")
        .update({ user_id: null, registrar_user_id: null })
        .or(`user_id.eq.${user.id},registrar_user_id.eq.${user.id}`);

      await supabase.from("registrar_profiles").delete().eq("user_id", user.id);

      await supabase.auth.signOut();
      setApplications([]);
      signOutLocal();
    } catch (err: unknown) {
      notify({ type: "error", text: err instanceof Error ? err.message : "Failed to delete registrar account" });
    } finally {
      setDeletingAccount(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHero
        icon={Settings}
        title="Profile Settings"
        subtitle="Your private registrar details and sign-in security."
      />

      <SettingsSection
        icon={UserRound}
        title="Registrar Private Information"
        description="Your name, address and contact number are kept strictly private and are never shown publicly."
        delay={90}
        className={cn(glow && "st-unlock")}
      >
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <InfoTile label="Username" value={profile.username ? `@${profile.username}` : "Not set"} />
          <InfoTile label="Account email" value={user.email || profile.email || "—"} />
        </div>
        <form onSubmit={handleSaveProfileSettings} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <Label htmlFor="pName">Full Name / Business Name *</Label>
              <Input id="pName" className={AI_FIELD} value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} required />
            </Field>
            <Field>
              <Label htmlFor="pPhone">Contact Number (Private) *</Label>
              <Input id="pPhone" className={AI_FIELD} placeholder="+94 77 123 4567" value={profile.contact_number} onChange={(e) => setProfile({ ...profile, contact_number: e.target.value })} required />
            </Field>
          </div>
          <Field>
            <Label htmlFor="pAddress">Residential / Business Address (Private) *</Label>
            <Input id="pAddress" className={AI_FIELD} placeholder="No. 123, Main Street, Colombo" value={profile.private_address} onChange={(e) => setProfile({ ...profile, private_address: e.target.value })} required />
          </Field>
          <Button type="submit" disabled={savingProfile} className={cn("ai-cta ai-cta--sm px-6", savingProfile && "ai-cta--busy")}>
            {savingProfile ? <Thinking text="Saving" /> : "Save Profile Settings"}
          </Button>
        </form>
      </SettingsSection>

      <SettingsSection
        icon={KeyRound}
        title="Change Password"
        description={
          <>
            Update the password for your registrar account ({profile.username ? `@${profile.username} · ` : ""}
            {user.email}).
          </>
        }
        delay={170}
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          {passwordError && <Notice tone="error">{passwordError}</Notice>}
          <PasswordField
            id="currPass"
            label="Current Password "
            hint="(leave blank if setting a password for the first time)"
            placeholder="Enter current password"
            value={currentPassword}
            onChange={setCurrentPassword}
            autoComplete="current-password"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <PasswordField id="newPass" label="New Password *" placeholder="Min 6 characters" value={newPassword} onChange={setNewPassword} autoComplete="new-password" required />
            <PasswordField id="confPass" label="Confirm New Password *" placeholder="Re-enter password" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" required />
          </div>
          <StrengthMeter password={newPassword} />
          <Button type="submit" disabled={updatingPassword} className={cn("ai-cta ai-cta--sm px-6", updatingPassword && "ai-cta--busy")}>
            {updatingPassword ? <Thinking text="Updating password" /> : "Update Password"}
          </Button>
        </form>
      </SettingsSection>

      <SettingsSection
        icon={Trash2}
        tone="danger"
        title="Delete Registrar Account"
        description={
          <>
            Deleting your registrar account permanently closes your profile,{" "}
            <strong>but will NOT remove any companies you have already submitted to Robin.</strong>
          </>
        }
        delay={250}
      >
        {!showDelete && (
          <Button type="button" variant="outline" className="h-10 rounded-full border-red-200 px-5 text-red-600 hover:bg-red-50" onClick={() => setShowDelete(true)}>
            <Lock className="size-4" aria-hidden /> I want to delete my account
          </Button>
        )}
        <Collapse open={showDelete}>
          <div className="space-y-3 pt-1">
            <Field>
              <Label htmlFor="delConfirm" className="text-xs text-slate-600">
                Type <strong>DELETE</strong> below to confirm account deletion:
              </Label>
              <Input id="delConfirm" className={AI_FIELD} placeholder="DELETE" value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2.5">
              <Button
                type="button"
                variant="outline"
                className={AI_OUTLINE}
                onClick={() => {
                  setShowDelete(false);
                  setDeleteConfirmText("");
                }}
              >
                Keep my account
              </Button>
              <Button
                type="button"
                disabled={deletingAccount || deleteConfirmText !== "DELETE"}
                className={cn("ai-cta ai-cta--sm ai-cta--danger px-6", deletingAccount && "ai-cta--busy-danger")}
                onClick={() => void handleDeleteRegistrarAccount()}
              >
                {deletingAccount ? <Thinking text="Deleting account" /> : "Delete My Registrar Account"}
              </Button>
            </div>
          </div>
        </Collapse>
      </SettingsSection>
    </div>
  );
}
