"use client";

// Admin: the Preview and Edit dialogs for a company submission.
// Presentation only; handlers and state stay in app/manage-applications/page.tsx.

import { useEffect, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Check, Download, ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AI_FIELD, AI_OUTLINE, Field } from "@/components/dashboard/ai-ui";
import { PlanBadge, StatusBadge, type SubmissionApp } from "@/components/admin/CompanySubmissions";
import { cn } from "@/lib/utils";

export type DocTab = "letter" | "br" | "kyc";

/** Dimmed, blurred backdrop + a panel that rises in. Closes on Esc or backdrop click. */
export function Modal({
  onClose,
  label,
  wide,
  children,
}: {
  onClose: () => void;
  label: string;
  wide?: boolean;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="vf-fade absolute inset-0 bg-robin-navy/40 backdrop-blur-[3px]" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cn(
          "vf-panel-in relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-[2rem] border border-white/80 bg-white/95 shadow-[0_30px_80px_rgba(15,61,138,0.35)] backdrop-blur-md",
          wide ? "max-w-4xl" : "max-w-lg",
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function Detail({ label, children, delay }: { label: string; children: ReactNode; delay: number }) {
  return (
    <div className="vf-row" style={{ "--i": delay } as CSSProperties}>
      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</span>
      <div className="mt-0.5 text-sm font-medium text-slate-900">{children}</div>
    </div>
  );
}

const TABS: { id: DocTab; label: string }[] = [
  { id: "br", label: "1. Company BR" },
  { id: "letter", label: "2. Authorization Letter" },
  { id: "kyc", label: "3. Additional KYC" },
];

function docInfo(app: SubmissionApp, tab: DocTab) {
  const base = app.company_name.replace(/\s+/g, "_");
  if (tab === "letter") return { title: "Authorization Letter", url: app.rep_letter_url, fileName: `${base}_Authorization_Letter` };
  if (tab === "kyc") return { title: "KYC Verification Form", url: app.kyc_document_url, fileName: `${base}_KYC_Form` };
  return { title: "Business Registration (BR)", url: app.br_document_url, fileName: `${base}_BR_Certificate` };
}

export function CompanyPreviewModal({
  app,
  tab,
  onTab,
  busy,
  onClose,
  onDownload,
  onApprove,
  onReject,
}: {
  app: SubmissionApp;
  tab: DocTab;
  onTab: (t: DocTab) => void;
  busy: boolean;
  onClose: () => void;
  onDownload: (url: string, fileName: string, app: SubmissionApp) => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  const doc = docInfo(app, tab);
  const isImage = /\.(png|jpe?g|webp|gif)$/i.test(doc.url.split("?")[0]);
  const rejected = app.status === "Rejected";

  return (
    <Modal onClose={onClose} label={`${app.company_name} submission`} wide>
      <header className="flex items-start justify-between gap-4 border-b border-robin-navy/10 bg-robin-navy/[0.03] px-6 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="truncate text-xl font-bold text-robin-navy">{app.company_name}</h2>
            <StatusBadge status={app.status} />
            <PlanBadge plan={app.subscription_plan} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            BR: <span className="font-mono">{app.br_number}</span> • Company login Gmail:{" "}
            <strong className="text-slate-700">{app.company_email || app.rep_email}</strong>
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full text-robin-navy transition-colors hover:bg-robin-navy/10">
          <X className="size-5" />
        </button>
      </header>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
        <div className="grid gap-4 rounded-2xl border border-robin-blue/15 bg-robin-blue/5 p-4 md:grid-cols-2">
          <Detail label="Registered office address" delay={0}>{app.office_address || "Not provided"}</Detail>
          <Detail label="Company contact number" delay={1}>{app.contact_number || "Not provided"}</Detail>
          <Detail label="Contact / representative" delay={2}>
            {app.rep_name} ({app.rep_role})
            <span className="block text-xs font-normal text-slate-600">{app.rep_email}</span>
          </Detail>
          <Detail label="Cardano wallet address" delay={3}>
            <code className="block break-all font-mono text-xs text-robin-navy">{app.wallet_address}</code>
          </Detail>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Documents">
              {TABS.map((t) => {
                const on = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => onTab(t.id)}
                    className={cn(
                      "rounded-full px-4 py-2 text-sm transition-all duration-300",
                      on
                        ? "bg-linear-to-r from-robin-navy to-robin-blue font-semibold text-white shadow-[0_10px_24px_rgba(0,136,235,0.35)]"
                        : "border border-robin-navy/15 bg-white font-medium text-robin-navy hover:bg-robin-blue/10",
                    )}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className={cn(AI_OUTLINE, "h-9 gap-2 px-4")} onClick={() => onDownload(doc.url, doc.fileName, app)}>
                <Download className="size-4" aria-hidden /> Download
              </Button>
              <a href={doc.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-full border border-robin-navy/20 px-4 text-sm font-medium text-robin-navy transition-colors hover:bg-robin-blue/10">
                Open tab <ExternalLink className="size-3.5" aria-hidden />
              </a>
            </div>
          </div>

          {/* key restarts the fade when the tab changes */}
          <div key={tab} className="vf-fade flex min-h-[380px] items-center justify-center overflow-hidden rounded-2xl border border-robin-navy/10 bg-robin-navy/5">
            {isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={doc.url} alt={doc.title} className="max-h-[450px] w-auto object-contain" />
            ) : (
              <iframe src={doc.url} title={doc.title} className="h-[420px] w-full border-0" />
            )}
          </div>
        </div>
      </div>

      <footer className="flex flex-col gap-3 border-t border-robin-navy/10 bg-robin-navy/[0.03] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-slate-500">
          {rejected
            ? "This submission was permanently rejected and cannot be approved."
            : "Approving verifies this company and enables Verified badges on their service letters."}
        </span>
        <div className="flex gap-3">
          <button
            type="button"
            disabled={busy || rejected}
            onClick={onReject}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-5 text-sm font-semibold text-rose-600 transition-all duration-300 hover:-translate-y-0.5 hover:bg-rose-100 disabled:pointer-events-none disabled:opacity-40"
          >
            {busy ? "Updating…" : "Reject submission"}
          </button>
          <button
            type="button"
            disabled={busy || app.status === "Verified" || rejected}
            onClick={onApprove}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-linear-to-r from-emerald-600 to-emerald-500 px-5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(16,185,129,0.35)] transition-all duration-300 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none"
          >
            <Check className="size-4" strokeWidth={3} aria-hidden />
            {busy ? "Updating…" : "Approve & verify"}
          </button>
        </div>
      </footer>
    </Modal>
  );
}

export interface EditValues {
  company_name: string;
  br_number: string;
  contact_number: string;
  office_address: string;
  rep_name: string;
  rep_role: string;
}

export function CompanyEditModal({
  values,
  onChange,
  saving,
  onSubmit,
  onClose,
}: {
  values: EditValues;
  onChange: (key: keyof EditValues, value: string) => void;
  saving: boolean;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}) {
  const field = (key: keyof EditValues, label: string, opts?: { type?: string }) => (
    <Field>
      <Label htmlFor={`adm-${key}`}>{label} *</Label>
      <Input
        id={`adm-${key}`}
        type={opts?.type}
        className={AI_FIELD}
        value={values[key]}
        onChange={(e) => onChange(key, e.target.value)}
        required
      />
    </Field>
  );

  return (
    <Modal onClose={onClose} label="Edit submission details">
      <header className="flex items-start justify-between gap-4 border-b border-robin-navy/10 px-6 py-4">
        <div>
          <h2 className="text-lg font-bold text-robin-navy">Edit submission details</h2>
          <p className="mt-0.5 text-xs text-slate-500">Correct spelling, address, contact or BR typos before approving verification.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full text-robin-navy transition-colors hover:bg-robin-navy/10">
          <X className="size-5" />
        </button>
      </header>

      <form onSubmit={onSubmit} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
        {field("company_name", "Legal company name")}
        <div className="grid gap-4 sm:grid-cols-2">
          {field("br_number", "Business registration (BR) number")}
          {field("contact_number", "Company contact number", { type: "tel" })}
        </div>
        {field("office_address", "Registered office address")}
        <div className="grid gap-4 sm:grid-cols-2">
          {field("rep_name", "Representative name")}
          {field("rep_role", "Designation")}
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" className={cn(AI_OUTLINE, "px-6")} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving} className={cn("ai-cta px-6", saving && "ai-cta--busy")}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
