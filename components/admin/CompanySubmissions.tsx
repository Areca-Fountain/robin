"use client";

// Admin: Company Submissions. Presentation only; every handler comes from
// app/manage-applications/page.tsx. Built from the company dashboard kit
// (Panel glass cards, StatusPill, EmptyState, ai-field inputs, vf-row stagger).

import type { CSSProperties } from "react";
import {
  Building2,
  Check,
  Eye,
  Pencil,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/dashboard/charts";
import { AI_FIELD, EmptyState } from "@/components/dashboard/ai-ui";
import { cn } from "@/lib/utils";

export interface SubmissionApp {
  id: string;
  registrar_user_id?: string | null;
  rep_name: string;
  rep_email: string;
  rep_role: string;
  rep_letter_url: string;
  company_name: string;
  company_email?: string | null;
  br_number: string;
  office_address?: string | null;
  contact_number?: string | null;
  br_document_url: string;
  kyc_document_url: string;
  wallet_address: string;
  status: string;
  subscription_plan?: string;
  created_at: string;
}

export const STATUS_FILTERS = ["ALL", "Pending", "Under Review", "Verified", "Rejected"] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

const PILL: Record<string, string> = {
  Verified: "bg-emerald-100 text-emerald-800 [--dot:#10b981]",
  "Under Review": "bg-robin-blue/10 text-robin-navy [--dot:#0088eb]",
  Pending: "bg-amber-100 text-amber-800 [--dot:#f59e0b]",
  Rejected: "bg-rose-100 text-rose-700 [--dot:#f43f5e]",
  Unverified: "bg-slate-100 text-slate-600 [--dot:#94a3b8]",
};

/** Status pill with a pulsing dot while the item still needs attention. */
export function StatusBadge({ status }: { status: string }) {
  const key = PILL[status] ? status : "Pending";
  const live = key === "Pending" || key === "Under Review";
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold", PILL[key])}>
      <span className={cn("size-2 rounded-full bg-(--dot)", live && "vf-halo")} aria-hidden />
      {status || "Pending"}
    </span>
  );
}

export function PlanBadge({ plan }: { plan?: string }) {
  const premium = plan === "Premium";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
        premium ? "bg-linear-to-r from-robin-navy to-robin-blue text-white" : "bg-slate-100 text-slate-600",
      )}
    >
      {plan || "Free"}
    </span>
  );
}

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

const ICON_BTN =
  "grid size-9 place-items-center rounded-full border border-robin-navy/15 bg-white text-robin-navy transition-all duration-300 hover:-translate-y-0.5 hover:bg-robin-blue/10 disabled:pointer-events-none disabled:opacity-35";

export default function CompanySubmissions({
  apps,
  allApps,
  loading,
  searchQuery,
  onSearch,
  statusFilter,
  onFilter,
  updatingId,
  deletingId,
  onPreview,
  onEdit,
  onApprove,
  onReject,
  onDelete,
}: {
  /** already filtered */
  apps: SubmissionApp[];
  /** unfiltered, for the count on each filter chip */
  allApps: SubmissionApp[];
  loading: boolean;
  searchQuery: string;
  onSearch: (v: string) => void;
  statusFilter: StatusFilter;
  onFilter: (f: StatusFilter) => void;
  updatingId: string | null;
  deletingId: string | null;
  onPreview: (app: SubmissionApp) => void;
  onEdit: (app: SubmissionApp) => void;
  onApprove: (app: SubmissionApp) => void;
  onReject: (app: SubmissionApp) => void;
  onDelete: (app: SubmissionApp) => void;
}) {
  const count = (f: StatusFilter) => (f === "ALL" ? allApps.length : allApps.filter((a) => a.status === f).length);

  return (
    <div className="space-y-5">
      {/* search + filters */}
      <Panel delay={0} className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-robin-blue" aria-hidden />
          <Input
            placeholder="Search company, BR number, phone or Gmail…"
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            className={cn(AI_FIELD, "!pl-11")}
            aria-label="Search company submissions"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
          {STATUS_FILTERS.map((f) => {
            const on = statusFilter === f;
            return (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => onFilter(f)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-all duration-300",
                  on
                    ? "bg-linear-to-r from-robin-navy to-robin-blue font-semibold text-white shadow-[0_10px_24px_rgba(0,136,235,0.35)]"
                    : "border border-robin-navy/15 bg-white font-medium text-robin-navy hover:-translate-y-0.5 hover:bg-robin-blue/10",
                )}
              >
                {f === "ALL" ? "All" : f}
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums",
                    on ? "bg-white/25" : "bg-robin-blue/10 text-robin-blue",
                  )}
                >
                  {count(f)}
                </span>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* list */}
      <Panel delay={80} className="p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-robin-navy">Company applications ({apps.length})</h2>
        <p className="mt-1 text-sm text-slate-500">
          Previewing or downloading documents moves a submission to <strong className="text-robin-navy">Under Review</strong>.
          Pending and Under Review entries can be edited for typos; Verified records are locked for audit integrity.
        </p>

        <div className="mt-5">
          {loading ? (
            <div role="status" aria-label="Loading company submissions" className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 animate-pulse rounded-2xl bg-robin-navy/5" />
              ))}
            </div>
          ) : apps.length === 0 ? (
            <EmptyState icon={Building2}>No company submissions match your current filter.</EmptyState>
          ) : (
            <ul className="space-y-3">
              {apps.map((app, i) => {
                const rejected = app.status === "Rejected";
                const verified = app.status === "Verified";
                const canEdit = app.status === "Pending" || app.status === "Under Review";
                const busy = updatingId === app.id;
                return (
                  <li
                    key={app.id}
                    className="vf-row group rounded-2xl border border-robin-navy/10 bg-white/70 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-robin-blue/30 hover:shadow-[0_14px_34px_rgba(15,61,138,0.12)]"
                    style={{ "--i": Math.min(i, 12) } as CSSProperties}
                  >
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-robin-navy to-robin-blue text-sm font-bold text-white shadow-[0_8px_20px_rgba(0,136,235,0.3)] transition-transform duration-300 group-hover:scale-105">
                          {initials(app.company_name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-robin-navy" title={app.company_name}>
                            {app.company_name}
                          </p>
                          <p className="font-mono text-xs text-slate-500">{app.br_number}</p>
                          <p className="mt-0.5 truncate text-xs text-slate-600">
                            {app.company_email || app.rep_email}
                            <span className="mx-1.5 text-slate-300">•</span>
                            {app.contact_number || `${app.rep_name} (${app.rep_role})`}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 xl:w-72 xl:justify-end">
                        <span className="rounded-full border border-robin-navy/15 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                          {app.registrar_user_id ? "Via Registrar" : "Direct Company"}
                        </span>
                        <PlanBadge plan={app.subscription_plan} />
                        <StatusBadge status={app.status} />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                        <button type="button" onClick={() => onPreview(app)} className="inline-flex h-9 items-center gap-2 rounded-full border border-robin-navy/20 bg-white px-4 text-sm font-semibold text-robin-navy transition-all duration-300 hover:-translate-y-0.5 hover:bg-robin-blue/10">
                          <Eye className="size-4" aria-hidden /> Preview
                        </button>
                        <button
                          type="button"
                          disabled={busy || verified || rejected}
                          onClick={() => onApprove(app)}
                          title={rejected ? "Rejected applications cannot be approved" : "Approve and verify company"}
                          className="inline-flex h-9 items-center gap-2 rounded-full bg-linear-to-r from-emerald-600 to-emerald-500 px-4 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(16,185,129,0.3)] transition-all duration-300 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-35 disabled:shadow-none"
                        >
                          <Check className="size-4" strokeWidth={3} aria-hidden /> {busy ? "Updating…" : "Approve"}
                        </button>
                        <button
                          type="button"
                          disabled={busy || rejected}
                          onClick={() => onReject(app)}
                          className="inline-flex h-9 items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-600 transition-all duration-300 hover:-translate-y-0.5 hover:bg-rose-100 disabled:pointer-events-none disabled:opacity-35"
                        >
                          <X className="size-4" aria-hidden /> Reject
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit ${app.company_name}`}
                          disabled={!canEdit}
                          onClick={() => onEdit(app)}
                          title={canEdit ? "Correct company or BR details" : "Verified or Rejected records cannot be edited"}
                          className={ICON_BTN}
                        >
                          <Pencil className="size-4" aria-hidden />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${app.company_name}`}
                          disabled={verified || deletingId === app.id}
                          onClick={() => onDelete(app)}
                          title={verified ? "Verified companies cannot be deleted" : "Delete spam or rejected submission"}
                          className={cn(ICON_BTN, "border-rose-200 text-rose-600 hover:bg-rose-50")}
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
