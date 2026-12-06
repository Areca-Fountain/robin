"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import { Building2, Check, FilePlus2, FileText, Mail, Send, Crown } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FileDrop from "@/components/register/FileDrop";
import {
  AI_FIELD,
  AI_OUTLINE,
  Field,
  Notice,
  PageHero,
  QuotaBar,
  StepCard,
  SuccessBadge,
  Thinking,
} from "@/components/dashboard/ai-ui";
import { checkCompanyEmail } from "@/components/registrar/helpers";
import { FREE_LIMIT, type RegistrarCtx } from "@/components/registrar/types";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "add-details", label: "Company details", icon: Building2 },
  { id: "add-letter", label: "Authorization letter", icon: FileText },
  { id: "add-gmail", label: "Company Gmail", icon: Mail },
  { id: "add-br", label: "BR document", icon: FilePlus2 },
] as const;

const isGmail = (v: string) => /^[^\s@]+@gmail\.com$/i.test(v.trim());

export default function AddSubmission({ ctx }: { ctx: RegistrarCtx }) {
  const { user, profile, applications, reloadApplications, notify, go, uploadDocumentFile } = ctx;

  const [companyName, setCompanyName] = useState("");
  const [brNumber, setBrNumber] = useState("");
  const [officeAddress, setOfficeAddress] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [repName, setRepName] = useState((user.user_metadata?.full_name as string | undefined) || profile.full_name || "");
  const [repRole, setRepRole] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [authLetterFile, setAuthLetterFile] = useState<File | null>(null);
  const [brDocFile, setBrDocFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState<{ name: string; email: string } | null>(null);

  const isFree = profile.subscription_plan === "Free";
  const used = applications.length;
  const limitReached = isFree && used >= FREE_LIMIT;

  const detailsDone = [companyName, brNumber, officeAddress, contactNumber, repName, repRole].every((v) => v.trim());
  const done = [detailsDone, authLetterFile !== null, isGmail(companyEmail), brDocFile !== null];
  const completed = done.filter(Boolean).length;
  const pct = (completed / STEPS.length) * 100;
  const currentStep = done.findIndex((d) => !d);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (limitReached) {
      notify({
        type: "error",
        text: "Free Plan limit reached (Up to 5 submissions). Please upgrade to the Premium Plan ($10/month) for unlimited submissions.",
      });
      go("manage-subscription");
      return;
    }
    if (!authLetterFile || !brDocFile) {
      setError("Please upload both the Company Authorization Letter and the Company BR document.");
      return;
    }
    if (!companyEmail.toLowerCase().endsWith("@gmail.com")) {
      setError("Please enter a valid Company Gmail address (@gmail.com) for company portal access.");
      return;
    }

    setSubmitting(true);
    try {
      const emailProblem = await checkCompanyEmail(companyEmail, user.email);
      if (emailProblem) {
        setError(emailProblem);
        return;
      }

      const authLetterUrl = await uploadDocumentFile(authLetterFile, "auth-letters");
      const brDocUrl = await uploadDocumentFile(brDocFile, "br-documents");

      const { error: insertError } = await supabase.from("company_applications").insert({
        user_id: user.id,
        registrar_user_id: user.id,
        company_name: companyName.trim(),
        company_email: companyEmail.trim().toLowerCase(),
        br_number: brNumber.trim(),
        office_address: officeAddress.trim(),
        contact_number: contactNumber.trim(),
        rep_name: repName.trim() || profile.full_name || "Authorized Registrar",
        rep_email: companyEmail.trim().toLowerCase(),
        rep_role: repRole.trim() || "Authorized Registrar",
        rep_letter_url: authLetterUrl,
        br_document_url: brDocUrl,
        kyc_document_url: brDocUrl,
        wallet_address: "Pending Company Wallet Connection",
        signed_message: `Submitted by Registrar (${user.email}) for ${companyName.trim()}`,
        wallet_signature: "registrar_submission",
        status: "Pending",
      });
      if (insertError) throw insertError;

      setSubmitted({ name: companyName.trim(), email: companyEmail.trim().toLowerCase() });
      setCompanyName("");
      setBrNumber("");
      setOfficeAddress("");
      setContactNumber("");
      setRepRole("");
      setCompanyEmail("");
      setAuthLetterFile(null);
      setBrDocFile(null);
      await reloadApplications();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit company registration");
    } finally {
      setSubmitting(false);
    }
  }

  // ---------------------------------------------------------------- success
  if (submitted) {
    return (
      <div className="space-y-6">
        <PageHero
          icon={FilePlus2}
          title="Add New Submissions"
          subtitle="Register a company on Robin. Once verified, its Gmail opens the Company Dashboard."
        />
        <section className="ai-card ai-pop-in mx-auto max-w-2xl p-8 text-center sm:p-10">
          <SuccessBadge />
          <h2 className="mt-6 text-2xl font-bold text-robin-navy">&ldquo;{submitted.name}&rdquo; submitted</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            Status is <strong>Pending</strong> until Robin&apos;s Admin team verifies the BR. Once verified, logging in with{" "}
            <strong className="break-all text-robin-navy">{submitted.email}</strong> opens the Company Dashboard.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button type="button" className="ai-cta ai-cta--sm px-6" onClick={() => go("manage-submissions")}>
              View my submissions
            </Button>
            <Button type="button" variant="outline" className={AI_OUTLINE} onClick={() => setSubmitted(null)}>
              Add another company
            </Button>
          </div>
        </section>
      </div>
    );
  }

  const rise = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

  return (
    <div className="space-y-6">
      <PageHero
        icon={FilePlus2}
        title="Add New Submissions"
        subtitle="Complete all 4 steps. Once verified by Robin's team, logging in with the Company Gmail grants access to the Company Dashboard."
      />

      {isFree && (
        <section className="ai-card anim-rise p-5" style={rise(60)}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <p className="font-semibold text-robin-navy">Free plan submissions</p>
            <p className="tabular-nums text-slate-600">
              {used} / {FREE_LIMIT} used
            </p>
          </div>
          <div className="mt-3">
            <QuotaBar used={used} limit={FREE_LIMIT} />
          </div>
          {limitReached && (
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-red-700">You&apos;ve reached the free limit. Upgrade to keep adding companies.</p>
              <Button type="button" className="ai-cta gold-cta ai-cta--sm px-5" onClick={() => go("manage-subscription")}>
                <Crown className="size-4" aria-hidden /> Go Premium
              </Button>
            </div>
          )}
        </section>
      )}

      <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        {/* progress */}
        <aside className="ai-card anim-rise p-5 lg:sticky lg:top-2" style={rise(100)}>
          <div className="flex items-center justify-between text-sm">
            <p className="font-semibold text-robin-navy">Progress</p>
            <p className="tabular-nums text-slate-500">
              {completed} / {STEPS.length}
            </p>
          </div>
          <div
            className="rg-bar mt-3"
            role="progressbar"
            aria-valuenow={completed}
            aria-valuemin={0}
            aria-valuemax={STEPS.length}
            aria-label="Submission progress"
          >
            <span style={{ width: `${pct}%` }} />
          </div>
          <ol className="mt-4 space-y-1">
            {STEPS.map((s, i) => {
              const state = done[i] ? "done" : i === currentStep ? "active" : "todo";
              return (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="rg-step" data-state={state}>
                    <span className="rg-dot">
                      {state === "done" ? <Check key="ok" className="vf-check-pop size-3.5" strokeWidth={3} /> : i + 1}
                    </span>
                    {s.label}
                  </a>
                </li>
              );
            })}
          </ol>
        </aside>

        <div className="min-w-0 space-y-5">
          {error && <Notice tone="error">{error}</Notice>}

          <div id="add-details" className="scroll-mt-4">
            <StepCard n={1} title="Basic details of the company" description="Exactly as they appear on the BR certificate." done={done[0]} delay={140}>
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field>
                    <Label htmlFor="compName">Legal Company Name *</Label>
                    <Input id="compName" className={AI_FIELD} placeholder="e.g. Acme Technologies (Pvt) Ltd" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
                  </Field>
                  <Field>
                    <Label htmlFor="brNum">Business Registration (BR) Number *</Label>
                    <Input id="brNum" className={AI_FIELD} placeholder="e.g. PV 00123456" value={brNumber} onChange={(e) => setBrNumber(e.target.value)} required />
                  </Field>
                </div>
                <Field>
                  <Label htmlFor="officeAddr">Registered Office Address *</Label>
                  <Input id="officeAddr" className={AI_FIELD} placeholder="e.g. No. 45, Galle Road, Colombo 03" value={officeAddress} onChange={(e) => setOfficeAddress(e.target.value)} required />
                </Field>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field>
                    <Label htmlFor="compPhone">Company Contact Number *</Label>
                    <Input id="compPhone" type="tel" className={AI_FIELD} placeholder="e.g. +94 11 234 5678" value={contactNumber} onChange={(e) => setContactNumber(e.target.value)} required />
                  </Field>
                  <Field>
                    <Label htmlFor="repName">Company Director / Contact Person *</Label>
                    <Input id="repName" className={AI_FIELD} placeholder="Full Name" value={repName} onChange={(e) => setRepName(e.target.value)} required />
                  </Field>
                </div>
                <Field>
                  <Label htmlFor="repRole">Designation *</Label>
                  <Input id="repRole" className={AI_FIELD} placeholder="e.g. Managing Director" value={repRole} onChange={(e) => setRepRole(e.target.value)} required />
                </Field>
              </div>
            </StepCard>
          </div>

          <div id="add-letter" className="scroll-mt-4">
            <StepCard n={2} title="Authorization letter from the company" description="The signed letter permitting you to register this company on Robin." done={done[1]} delay={200}>
              <FileDrop
                id="authLetter"
                label="Authorization Letter"
                hint="PDF, PNG or JPG, up to 4 MB"
                file={authLetterFile}
                onChange={setAuthLetterFile}
                onInvalid={setError}
              />
            </StepCard>
          </div>

          <div id="add-gmail" className="scroll-mt-4">
            <StepCard n={3} title="Company Gmail account" description="When someone from the company logs into Robin with this Gmail address, they automatically receive the Company Dashboard." done={done[2]} delay={260}>
              <Field>
                <Label htmlFor="compEmail">Company Gmail *</Label>
                <div className="cl-input relative">
                  <Input
                    id="compEmail"
                    type="email"
                    className={cn(AI_FIELD, "pr-11")}
                    placeholder="company.official@gmail.com"
                    value={companyEmail}
                    onChange={(e) => setCompanyEmail(e.target.value)}
                    aria-invalid={companyEmail.length > 0 && !isGmail(companyEmail)}
                    required
                  />
                  <Mail className="cl-input__icon" aria-hidden />
                </div>
                {companyEmail.length > 0 && !isGmail(companyEmail) && (
                  <p className="vf-fade text-xs text-amber-700">Use a Gmail address ending in @gmail.com.</p>
                )}
              </Field>
            </StepCard>
          </div>

          <div id="add-br" className="scroll-mt-4">
            <StepCard n={4} title="Submit the company BR document" description="Status stays Pending until Robin's Admin team verifies the BR." done={done[3]} delay={320}>
              <FileDrop
                id="brDoc"
                label="Business Registration (BR) Certificate"
                hint="PDF, PNG or JPG, up to 4 MB"
                file={brDocFile}
                onChange={setBrDocFile}
                onInvalid={setError}
              />
            </StepCard>
          </div>

          <section
            className="ai-card anim-rise flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
            style={rise(380)}
          >
            <p className="text-sm text-slate-600">
              {completed === STEPS.length
                ? "Everything is filled in. Ready to send to Robin's team."
                : `${STEPS.length - completed} ${STEPS.length - completed === 1 ? "step" : "steps"} to go.`}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" className={AI_OUTLINE} onClick={() => go("manage-submissions")} disabled={submitting}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className={cn("ai-cta px-7", completed === STEPS.length && !submitting && "ai-cta--go", submitting && "ai-cta--busy")}
              >
                {submitting ? (
                  <Thinking text="Uploading & submitting" />
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <Send className="size-4" aria-hidden /> Submit Company Registration
                  </span>
                )}
              </Button>
            </div>
          </section>
        </div>
      </form>
    </div>
  );
}
