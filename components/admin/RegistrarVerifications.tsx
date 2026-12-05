"use client";

// Admin: Registrar Verifications. Presentation only; handlers live in
// app/manage-applications/page.tsx. Same kit as Company Submissions.

import { useState, type CSSProperties } from "react";
import { Check, Eye, FileX, Search, Trash2, UserCheck, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/dashboard/charts";
import { AI_FIELD, EmptyState } from "@/components/dashboard/ai-ui";
import { Detail, Modal } from "@/components/admin/CompanyModals";
import { PlanBadge, StatusBadge } from "@/components/admin/CompanySubmissions";
import { cn } from "@/lib/utils";

export interface RegistrarRow {
  user_id: string;
  registrar_type: string;
  full_name: string;
  private_address: string;
  contact_number: string;
  nic_or_br_number: string;
  verification_doc_url: string;
  verification_status: string;
  subscription_plan: string;
}

const FILTERS = ["ALL", "Pending", "Unverified", "Verified", "Rejected"] as const;
type Filter = (typeof FILTERS)[number];

const ICON_BTN =
  "grid size-9 place-items-center rounded-full border border-rose-200 bg-white text-rose-600 transition-all duration-300 hover:-translate-y-0.5 hover:bg-rose-50 disabled:pointer-events-none disabled:opacity-35";

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?"
  );
}

const isImg = (url: string) => /\.(png|jpe?g|webp|gif)$/i.test(url.split("?")[0]);

export default function RegistrarVerifications({
  registrars,
  loading,
  updatingId,
  deletingId,
  onPreview,
  onVerify,
  onReject,
  onDelete,
}: {
  registrars: RegistrarRow[];
  loading: boolean;
  updatingId: string | null;
  deletingId: string | null;
  onPreview: (r: RegistrarRow) => void;
  onVerify: (r: RegistrarRow) => void;
  onReject: (r: RegistrarRow) => void;
  onDelete: (r: RegistrarRow) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");

  const count = (f: Filter) => (f === "ALL" ? registrars.length : registrars.filter((r) => r.verification_status === f).length);
  const q = query.toLowerCase();
  const shown = registrars.filter(
    (r) =>
      (filter === "ALL" || r.verification_status === filter) &&
      (r.full_name.toLowerCase().includes(q) ||
        r.nic_or_br_number.toLowerCase().includes(q) ||
        r.contact_number.toLowerCase().includes(q)),
  );

  return (
    <div className="space-y-5">
      <Panel className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-robin-blue" aria-hidden />
          <Input
            placeholder="Search name, NIC / BR number or phone…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={cn(AI_FIELD, "!pl-11")}
            aria-label="Search registrars"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by KYC status">
          {FILTERS.map((f) => {
            const on = filter === f;
            return (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setFilter(f)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-all duration-300",
                  on
                    ? "bg-linear-to-r from-robin-navy to-robin-blue font-semibold text-white shadow-[0_10px_24px_rgba(0,136,235,0.35)]"
                    : "border border-robin-navy/15 bg-white font-medium text-robin-navy hover:-translate-y-0.5 hover:bg-robin-blue/10",
                )}
              >
                {f === "ALL" ? "All" : f}
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums", on ? "bg-white/25" : "bg-robin-blue/10 text-robin-blue")}>
                  {count(f)}
                </span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel delay={80} className="p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-robin-navy">Registrar identity verifications ({shown.length})</h2>
        <p className="mt-1 text-sm text-slate-500">
          Verify third-party registrars who submitted their National Identity Card (NIC) or Business Registration (BR).
          Verified registrars are locked and cannot be deleted.
        </p>

        <div className="mt-5">
          {loading && registrars.length === 0 ? (
            <div role="status" aria-label="Loading registrars" className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-2xl bg-robin-navy/5" />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <EmptyState icon={UserCheck}>
              {registrars.length === 0 ? "No registrar profiles found yet." : "No registrars match your current filter."}
            </EmptyState>
          ) : (
            <ul className="space-y-3">
              {shown.map((reg, i) => {
                const rejected = reg.verification_status === "Rejected";
                const verified = reg.verification_status === "Verified";
                const busy = updatingId === reg.user_id;
                return (
                  <li
                    key={reg.user_id}
                    className="vf-row group rounded-2xl border border-robin-navy/10 bg-white/70 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-robin-blue/30 hover:shadow-[0_14px_34px_rgba(15,61,138,0.12)]"
                    style={{ "--i": Math.min(i, 12) } as CSSProperties}
                  >
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-linear-to-br from-robin-navy to-robin-blue text-sm font-bold text-white shadow-[0_8px_20px_rgba(0,136,235,0.3)] transition-transform duration-300 group-hover:scale-105">
                          {initials(reg.full_name || "Unnamed")}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-robin-navy">{reg.full_name || "Unnamed Registrar"}</p>
                          <p className="text-xs text-slate-500">{reg.contact_number || "No phone"}</p>
                          <p className="mt-0.5 font-mono text-xs text-slate-600">
                            {reg.registrar_type === "Individual" ? "NIC" : "BR"}: {reg.nic_or_br_number || "Not submitted"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 xl:w-72 xl:justify-end">
                        <span className="rounded-full border border-robin-navy/15 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                          {reg.registrar_type}
                        </span>
                        <PlanBadge plan={reg.subscription_plan} />
                        <StatusBadge status={reg.verification_status} />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                        <button type="button" onClick={() => onPreview(reg)} className="inline-flex h-9 items-center gap-2 rounded-full border border-robin-navy/20 bg-white px-4 text-sm font-semibold text-robin-navy transition-all duration-300 hover:-translate-y-0.5 hover:bg-robin-blue/10">
                          <Eye className="size-4" aria-hidden /> Review
                        </button>
                        <button
                          type="button"
                          disabled={busy || verified || rejected}
                          onClick={() => onVerify(reg)}
                          className="inline-flex h-9 items-center gap-2 rounded-full bg-linear-to-r from-emerald-600 to-emerald-500 px-4 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(16,185,129,0.3)] transition-all duration-300 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-35 disabled:shadow-none"
                        >
                          <Check className="size-4" strokeWidth={3} aria-hidden /> {busy ? "Updating…" : "Verify"}
                        </button>
                        <button
                          type="button"
                          disabled={busy || rejected}
                          onClick={() => onReject(reg)}
                          className="inline-flex h-9 items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-600 transition-all duration-300 hover:-translate-y-0.5 hover:bg-rose-100 disabled:pointer-events-none disabled:opacity-35"
                        >
                          <X className="size-4" aria-hidden /> Reject
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${reg.full_name || "registrar"}`}
                          disabled={verified || deletingId === reg.user_id}
                          onClick={() => onDelete(reg)}
                          title={verified ? "Verified registrars cannot be deleted" : "Remove unverified or rejected registrar profile"}
                          className={ICON_BTN}
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Panel>
    </div>
  );
}

export function RegistrarReviewModal({
  reg,
  busy,
  onClose,
  onVerify,
  onReject,
}: {
  reg: RegistrarRow;
  busy: boolean;
  onClose: () => void;
  onVerify: () => void;
  onReject: () => void;
}) {
  const rejected = reg.verification_status === "Rejected";
  const doc = reg.verification_doc_url;
  const idLabel = reg.registrar_type === "Individual" ? "NIC" : "BR";

  return (
    <Modal onClose={onClose} label={`Registrar KYC ${reg.full_name}`} wide>
      <header className="flex items-start justify-between gap-4 border-b border-robin-navy/10 bg-robin-navy/[0.03] px-6 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="truncate text-xl font-bold text-robin-navy">{reg.full_name || "Unnamed Registrar"}</h2>
            <StatusBadge status={reg.verification_status} />
            <PlanBadge plan={reg.subscription_plan} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Category: {reg.registrar_type} • {idLabel}: <strong className="font-mono text-slate-700">{reg.nic_or_br_number || "Not submitted"}</strong>
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full text-robin-navy transition-colors hover:bg-robin-navy/10">
          <X className="size-5" />
        </button>
      </header>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <div className="grid gap-4 rounded-2xl border border-robin-blue/15 bg-robin-blue/5 p-4 sm:grid-cols-2">
          <Detail label="Private contact" delay={0}>{reg.contact_number || "N/A"}</Detail>
          <Detail label="Private address" delay={1}>{reg.private_address || "N/A"}</Detail>
        </div>

        {doc ? (
          <div className="vf-fade flex min-h-[320px] items-center justify-center overflow-hidden rounded-2xl border border-robin-navy/10 bg-robin-navy/5">
            {isImg(doc) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={doc} alt="Registrar KYC document" className="max-h-[400px] w-auto object-contain" />
            ) : (
              <iframe src={doc} title="Registrar KYC document" className="h-[380px] w-full border-0" />
            )}
          </div>
        ) : (
          <EmptyState icon={FileX}>No NIC / BR document uploaded yet.</EmptyState>
        )}
      </div>

      <footer className="flex flex-col gap-3 border-t border-robin-navy/10 bg-robin-navy/[0.03] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-slate-500">
          {rejected ? "This verification was rejected and cannot be approved again." : "Verifying confirms this registrar's identity."}
        </span>
        <div className="flex gap-3">
          <button type="button" disabled={busy || rejected} onClick={onReject} className="inline-flex h-10 items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-5 text-sm font-semibold text-rose-600 transition-all duration-300 hover:-translate-y-0.5 hover:bg-rose-100 disabled:pointer-events-none disabled:opacity-40">
            {busy ? "Updating…" : "Reject KYC"}
          </button>
          <button type="button" disabled={busy || reg.verification_status === "Verified" || rejected} onClick={onVerify} className="inline-flex h-10 items-center gap-2 rounded-full bg-linear-to-r from-emerald-600 to-emerald-500 px-5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(16,185,129,0.35)] transition-all duration-300 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none">
            <Check className="size-4" strokeWidth={3} aria-hidden />
            {busy ? "Updating…" : "Approve & verify"}
          </button>
        </div>
      </footer>
    </Modal>
  );
}
