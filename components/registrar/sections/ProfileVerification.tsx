"use client";

import { useState, type FormEvent } from "react";
import { BadgeCheck, Building2, ExternalLink, ShieldCheck, UserRound } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { openDocument } from "@/lib/documents-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FileDrop from "@/components/register/FileDrop";
import { AI_FIELD, Field, Notice, PageHero, StatusPill, Thinking } from "@/components/dashboard/ai-ui";
import { SettingsSection } from "@/components/dashboard/settings-ui";
import { StatusTrack } from "@/components/registrar/registrar-ui";
import type { RegistrarCtx } from "@/components/registrar/types";
import { cn } from "@/lib/utils";

export default function ProfileVerification({ ctx }: { ctx: RegistrarCtx }) {
  const { user, profile, setProfile, notify, uploadDocumentFile } = ctx;

  const [verificationFile, setVerificationFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const status = profile.verification_status;
  const verified = status === "Verified";
  const pending = status === "Pending";
  const rejected = status === "Rejected";
  const isIndividual = profile.registrar_type === "Individual";

  const steps = [
    { label: "Documents submitted", state: (pending || verified || rejected ? "done" : "todo") as "done" | "todo" },
    { label: "Robin team review", state: (verified || rejected ? "done" : pending ? "active" : "todo") as "done" | "active" | "todo" },
    {
      label: verified ? "Verified" : rejected ? "Not approved" : "Decision",
      state: (verified ? "done" : rejected ? "bad" : "todo") as "done" | "bad" | "todo",
    },
  ];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!profile.nic_or_br_number.trim()) {
      setError(`Please enter your ${isIndividual ? "NIC Number" : "Business BR Number"}.`);
      return;
    }

    setSubmitting(true);
    notify(null);
    try {
      let docUrl = profile.verification_doc_url;
      if (verificationFile) {
        docUrl = await uploadDocumentFile(verificationFile, "registrar-kyc");
      }
      if (!docUrl) {
        throw new Error(
          `Please upload a clear scan/photo of your ${isIndividual ? "National Identity Card (NIC)" : "Business Registration (BR)"}.`,
        );
      }

      const { error: upsertError } = await supabase.from("registrar_profiles").upsert(
        {
          user_id: user.id,
          email: user.email || profile.email || "",
          username: profile.username || null,
          registrar_type: profile.registrar_type,
          full_name: profile.full_name,
          private_address: profile.private_address,
          contact_number: profile.contact_number,
          nic_or_br_number: profile.nic_or_br_number.trim(),
          verification_doc_url: docUrl,
          verification_status: "Pending",
          subscription_plan: profile.subscription_plan,
          subscription_status: profile.subscription_status,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
      if (upsertError) throw upsertError;

      setProfile((prev) => ({ ...prev, verification_doc_url: docUrl, verification_status: "Pending" }));
      setVerificationFile(null);
      notify({ type: "success", text: "Verification documents submitted! Robin's Admin team will review your NIC/BR shortly." });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit verification");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHero
        icon={BadgeCheck}
        title="Profile Verification"
        subtitle="Verify your identity with your NIC (individuals) or BR (businesses)."
      />

      <SettingsSection
        icon={ShieldCheck}
        title="Registrar Identity Verification"
        description="Robin's team checks your document before your registrar profile is marked Verified."
        tone={verified ? "blue" : rejected ? "danger" : "warn"}
        badge={<StatusPill tone={verified ? "ok" : rejected ? "bad" : pending ? "wait" : "off"}>{status}</StatusPill>}
        delay={90}
      >
        <div className="space-y-5">
          <StatusTrack steps={steps} />

          {verified ? (
            <Notice tone="ok">Your identity is verified. No further action is needed.</Notice>
          ) : rejected ? (
            <Notice tone="error">Your verification was not approved. Upload a clearer copy and submit again.</Notice>
          ) : pending ? (
            <Notice tone="warn">Your documents are with Robin&apos;s team. You&apos;ll see the status change here once they&apos;re reviewed.</Notice>
          ) : (
            <Notice tone="info">Choose your account category, enter the number and upload a clear copy to start verification.</Notice>
          )}

          {error && <Notice tone="error">{error}</Notice>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <fieldset className="space-y-2" disabled={verified}>
              <legend className="mb-2 text-sm font-medium text-robin-navy">Registrar Account Category *</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    { type: "Individual", icon: UserRound, text: "Verify using National Identity Card (NIC)" },
                    { type: "Business", icon: Building2, text: "Verify using Business Registration (BR)" },
                  ] as const
                ).map(({ type, icon: Icon, text }) => {
                  const on = profile.registrar_type === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      aria-pressed={on}
                      data-on={on}
                      onClick={() => setProfile({ ...profile, registrar_type: type })}
                      className="rgr-choice vp-card"
                    >
                      <span className="flex items-center gap-3">
                        <span className="rgr-choice__icon">
                          <Icon className="size-5" aria-hidden />
                        </span>
                        <span className="min-w-0">
                          <span className={cn("block text-sm font-semibold", on ? "text-robin-navy" : "text-slate-700")}>{type}</span>
                          <span className="block text-xs font-normal text-slate-500">{text}</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <Field>
              <Label htmlFor="nicBrNum">
                {isIndividual ? "National Identity Card (NIC) Number *" : "Business Registration (BR) Number *"}
              </Label>
              <Input
                id="nicBrNum"
                className={AI_FIELD}
                placeholder={isIndividual ? "e.g. 199912345678 or 991234567V" : "e.g. PV 00987654"}
                value={profile.nic_or_br_number}
                onChange={(e) => setProfile({ ...profile, nic_or_br_number: e.target.value })}
                disabled={verified}
                required
              />
            </Field>

            <div className="space-y-2">
              <FileDrop
                id="kycUpload"
                label={isIndividual ? "NIC Copy (front & back, PDF or image) *" : "Business Registration (BR) Certificate *"}
                hint="PDF, PNG or JPG, up to 4 MB"
                file={verificationFile}
                onChange={setVerificationFile}
                onInvalid={setError}
              />
              {profile.verification_doc_url && (
                <button
                  type="button"
                  onClick={() => void openDocument(profile.verification_doc_url)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-robin-blue hover:underline"
                >
                  View currently uploaded document <ExternalLink className="size-3.5" aria-hidden />
                </button>
              )}
            </div>

            <Button
              type="submit"
              disabled={submitting || verified}
              className={cn("ai-cta px-7", verified && "ai-cta--go", submitting && "ai-cta--busy")}
            >
              {submitting ? (
                <Thinking text="Submitting for verification" />
              ) : verified ? (
                <span className="inline-flex items-center gap-2">
                  <BadgeCheck className="size-4" aria-hidden /> Verified Registrar
                </span>
              ) : (
                "Submit for Verification"
              )}
            </Button>
          </form>
        </div>
      </SettingsSection>
    </div>
  );
}
