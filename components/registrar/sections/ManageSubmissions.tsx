"use client";

import { useMemo, useState, type CSSProperties, type FormEvent } from "react";
import {
  ArrowUpDown,
  BadgeCheck,
  Building2,
  CalendarDays,
  ExternalLink,
  FileText,
  FolderOpen,
  Info,
  Inbox,
  Layers,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Clock3,
  ScanSearch,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { openDocument } from "@/lib/documents-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KpiCard, Panel } from "@/components/dashboard/charts";
import {
  AI_FIELD,
  AI_OUTLINE,
  EmptyState,
  Field,
  PageHero,
  Thinking,
} from "@/components/dashboard/ai-ui";
import { InfoTile, Modal } from "@/components/dashboard/settings-ui";
import {
  AppStatusPill,
  FilterPills,
  QuotaRing,
  RegDialog,
  STATUS_META,
  STATUS_ORDER,
  StatusTrack,
  delay,
  normalizeStatus,
  timeAgo,
  trackForApplication,
} from "@/components/registrar/registrar-ui";
import { checkCompanyEmail } from "@/components/registrar/helpers";
import { FREE_LIMIT, type AppStatus, type CompanyApplication, type RegistrarCtx } from "@/components/registrar/types";
import { cn } from "@/lib/utils";

type Filter = "all" | AppStatus;
type Sort = "new" | "old";

const UNDER_REVIEW_MSG =
  "This company registration is currently under review or already verified by the Robin Admin team, so it can no longer be edited or deleted.";

/** Tiny bar showing this status' share of all submissions. */
function ShareBar({ pct, label, value }: { pct: number; label: string; value: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
        <span>{label}</span>
        <span className="font-semibold tabular-nums text-robin-navy">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-robin-navy/10">
        <div
          className="db-bar h-full rounded-full bg-linear-to-r from-robin-navy to-robin-blue"
          style={{ width: `${pct}%`, "--d": "450ms" } as CSSProperties}
        />
      </div>
    </div>
  );
}

export default function ManageSubmissions({ ctx }: { ctx: RegistrarCtx }) {
  const { user, profile, applications, appsLoading, reloadApplications, setApplications, notify, go } = ctx;

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("new");
  // Rendered only after sign-in, in the browser, so reading the clock here is safe.
  const [now] = useState(() => Date.now());

  const [previewApp, setPreviewApp] = useState<CompanyApplication | null>(null);
  const [reviewPopup, setReviewPopup] = useState<{ title: string; message: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<CompanyApplication | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [editingApp, setEditingApp] = useState<CompanyApplication | null>(null);
  const [editCompanyName, setEditCompanyName] = useState("");
  const [editBrNumber, setEditBrNumber] = useState("");
  const [editOfficeAddress, setEditOfficeAddress] = useState("");
  const [editContactNumber, setEditContactNumber] = useState("");
  const [editCompanyEmail, setEditCompanyEmail] = useState("");
  const [editRepName, setEditRepName] = useState("");
  const [editRepRole, setEditRepRole] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const isFree = profile.subscription_plan === "Free";
  const total = applications.length;

  const counts = useMemo(() => {
    const c: Record<AppStatus, number> = { Pending: 0, "Under Review": 0, Verified: 0, Rejected: 0 };
    for (const a of applications) c[normalizeStatus(a.status)] += 1;
    return c;
  }, [applications]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = applications.filter((a) => {
      if (filter !== "all" && normalizeStatus(a.status) !== filter) return false;
      if (!q) return true;
      return [a.company_name, a.br_number, a.company_email, a.rep_email, a.rep_name]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
    return [...list].sort((a, b) => {
      const d = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return sort === "new" ? -d : d;
    });
  }, [applications, filter, query, sort]);

  const pct = (n: number) => (total ? (n / total) * 100 : 0);

  // ---- actions (same checks as before: always ask the server for the latest status first) ----

  async function latestStatus(app: CompanyApplication) {
    const { data: latest } = await supabase.from("company_applications").select("status").eq("id", app.id).single();
    const current = (latest?.status as string | undefined) || app.status;
    if (current !== app.status) await reloadApplications();
    return current;
  }

  async function openEditModal(app: CompanyApplication) {
    const current = await latestStatus(app);

    if (current === "Under Review" || current === "Verified") {
      setReviewPopup({ title: "Submission Under Review", message: UNDER_REVIEW_MSG });
      return;
    }
    if (current === "Rejected") {
      setReviewPopup({
        title: "Editing Unavailable",
        message:
          "This application has been rejected by the admin team and cannot be edited. You can delete it and submit a new application.",
      });
      return;
    }

    setPreviewApp(null);
    setEditingApp(app);
    setEditCompanyName(app.company_name);
    setEditBrNumber(app.br_number);
    setEditOfficeAddress(app.office_address || "");
    setEditContactNumber(app.contact_number || "");
    setEditCompanyEmail(app.company_email || app.rep_email);
    setEditRepName(app.rep_name);
    setEditRepRole(app.rep_role);
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingApp) return;
    setSavingEdit(true);
    notify(null);

    try {
      const { data: latest, error: checkError } = await supabase
        .from("company_applications")
        .select("status")
        .eq("id", editingApp.id)
        .single();
      if (checkError) throw checkError;

      if (latest.status !== "Pending") {
        setEditingApp(null);
        await reloadApplications();
        setReviewPopup({
          title: "Submission Under Review",
          message: "This company registration is currently under review by the Robin Admin team, so it can no longer be edited or deleted.",
        });
        return;
      }

      const currentEmail = (editingApp.company_email || editingApp.rep_email || "").toLowerCase();
      if (editCompanyEmail.trim().toLowerCase() !== currentEmail) {
        const emailProblem = await checkCompanyEmail(editCompanyEmail, user.email);
        if (emailProblem) {
          notify({ type: "error", text: emailProblem });
          return;
        }
      }

      const { error } = await supabase
        .from("company_applications")
        .update({
          rep_email: editCompanyEmail.trim().toLowerCase(),
          company_name: editCompanyName.trim(),
          br_number: editBrNumber.trim(),
          office_address: editOfficeAddress.trim(),
          contact_number: editContactNumber.trim(),
          company_email: editCompanyEmail.trim().toLowerCase(),
          rep_name: editRepName.trim(),
          rep_role: editRepRole.trim(),
        })
        .eq("id", editingApp.id)
        .eq("status", "Pending");
      if (error) throw error;

      setEditingApp(null);
      notify({ type: "success", text: "Submission updated successfully." });
      await reloadApplications();
    } catch (err: unknown) {
      notify({ type: "error", text: err instanceof Error ? err.message : "Failed to update submission" });
    } finally {
      setSavingEdit(false);
    }
  }

  async function requestDelete(app: CompanyApplication) {
    const current = await latestStatus(app);
    if (current === "Under Review" || current === "Verified") {
      setReviewPopup({ title: "Submission Under Review", message: UNDER_REVIEW_MSG });
      return;
    }
    setConfirmDelete(app);
  }

  async function doDelete(app: CompanyApplication) {
    setDeletingId(app.id);
    notify(null);
    try {
      const { error } = await supabase
        .from("company_applications")
        .delete()
        .eq("id", app.id)
        .in("status", ["Pending", "Rejected"]);
      if (error) throw error;
      setApplications((prev) => prev.filter((item) => item.id !== app.id));
      setConfirmDelete(null);
      notify({ type: "success", text: `Submission "${app.company_name}" removed.` });
    } catch (err: unknown) {
      setConfirmDelete(null);
      notify({ type: "error", text: err instanceof Error ? err.message : "Failed to delete submission" });
    } finally {
      setDeletingId(null);
    }
  }

  const filterOptions: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "All", count: total },
    ...STATUS_ORDER.map((s) => ({ id: s as Filter, label: STATUS_META[s].label, count: counts[s] })),
  ];

  return (
    <div className="space-y-5">
      <PageHero
        icon={FolderOpen}
        title="Manage Submissions"
        subtitle="Track verification status, inspect submitted BR and authorization letters, or edit pending entries."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              className={cn(AI_OUTLINE, "bg-white/85 backdrop-blur-md")}
              onClick={() => void reloadApplications()}
              disabled={appsLoading}
            >
              <RefreshCw className={cn("size-4", appsLoading && "animate-spin")} aria-hidden />
              {appsLoading ? "Refreshing" : "Refresh"}
            </Button>
            <Button type="button" className="ai-cta ai-cta--sm px-5" onClick={() => go("add-submission")}>
              <Plus className="size-4" aria-hidden /> Add New Submission
            </Button>
          </div>
        }
      />

      {/* KPI row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Submissions"
          icon={<Layers className="size-5" />}
          value={total}
          hint={isFree ? `${Math.max(0, FREE_LIMIT - total)} of ${FREE_LIMIT} free slots left` : "Premium · unlimited slots"}
          delay={80}
          footer={<ShareBar pct={isFree ? Math.min(100, (total / FREE_LIMIT) * 100) : 100} label="Plan quota" value={isFree ? `${total} / ${FREE_LIMIT}` : "∞"} />}
        />
        <KpiCard
          label="Pending"
          icon={<Clock3 className="size-5" />}
          value={counts.Pending}
          hint="Waiting for Robin's team"
          delay={160}
          footer={<ShareBar pct={pct(counts.Pending)} label="Share of total" value={`${Math.round(pct(counts.Pending))}%`} />}
        />
        <KpiCard
          label="Under Review"
          icon={<ScanSearch className="size-5" />}
          value={counts["Under Review"]}
          hint="Locked while Robin reviews"
          delay={240}
          footer={<ShareBar pct={pct(counts["Under Review"])} label="Share of total" value={`${Math.round(pct(counts["Under Review"]))}%`} />}
        />
        <KpiCard
          label="Verified"
          icon={<BadgeCheck className="size-5" />}
          value={counts.Verified}
          hint="Company dashboards unlocked"
          delay={320}
          footer={<ShareBar pct={pct(counts.Verified)} label="Share of total" value={`${Math.round(pct(counts.Verified))}%`} />}
        />
      </div>

      {/* pipeline + quota */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <Panel delay={200} className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-robin-navy">Verification Pipeline</h2>
              <p className="text-sm text-slate-500">Where your submitted companies are right now</p>
            </div>
            <span className="rounded-full bg-robin-blue/10 px-3 py-1 text-xs font-semibold text-robin-navy tabular-nums">
              {total} {total === 1 ? "company" : "companies"}
            </span>
          </div>

          {total === 0 ? (
            <p className="mt-5 rounded-2xl border border-dashed border-robin-navy/15 px-4 py-8 text-center text-sm text-slate-500">
              Your pipeline appears here once you submit a company.
            </p>
          ) : (
            <>
              <div className="mt-5 flex h-3.5 gap-1 overflow-hidden rounded-full bg-robin-navy/8" role="img" aria-label="Submissions by status">
                {STATUS_ORDER.filter((s) => counts[s] > 0).map((s, i) => (
                  <span
                    key={s}
                    className="db-bar block h-full rounded-full"
                    style={{ width: `${pct(counts[s])}%`, background: STATUS_META[s].accent, "--d": `${300 + i * 140}ms` } as CSSProperties}
                  />
                ))}
              </div>
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {STATUS_ORDER.map((s, i) => {
                  const Icon = STATUS_META[s].icon;
                  const active = filter === s;
                  return (
                    <li key={s} className="vf-row" style={{ "--i": i } as CSSProperties}>
                      <button
                        type="button"
                        onClick={() => setFilter(active ? "all" : s)}
                        aria-pressed={active}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-300 hover:translate-x-0.5",
                          active ? "bg-robin-blue/10" : "hover:bg-robin-navy/5",
                        )}
                      >
                        <span
                          className="grid size-9 shrink-0 place-items-center rounded-full text-white"
                          style={{ background: STATUS_META[s].accent }}
                        >
                          <Icon className="size-4" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-robin-navy">{STATUS_META[s].label}</span>
                          <span className="block truncate text-xs text-slate-500">{STATUS_META[s].hint}</span>
                        </span>
                        <span className="text-lg font-bold tabular-nums text-slate-900">{counts[s]}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Panel>

        <Panel delay={280} className="flex flex-col p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-robin-navy">Plan Quota</h2>
          <p className="text-sm text-slate-500">{profile.subscription_plan} plan</p>
          <div className="my-4 flex flex-1 items-center justify-center gap-5">
            <QuotaRing used={total} limit={isFree ? FREE_LIMIT : null} />
            <div className="min-w-0 space-y-2 text-sm text-slate-600">
              {isFree ? (
                <>
                  <p>
                    <strong className="text-robin-navy">{Math.max(0, FREE_LIMIT - total)}</strong> free{" "}
                    {FREE_LIMIT - total === 1 ? "slot" : "slots"} left
                  </p>
                  <button
                    type="button"
                    onClick={() => go("manage-subscription")}
                    className="text-sm font-semibold text-robin-blue hover:underline"
                  >
                    Go Premium →
                  </button>
                </>
              ) : (
                <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">Unlimited submissions unlocked</p>
              )}
            </div>
          </div>
        </Panel>
      </div>

      {/* list */}
      <Panel delay={340} className="p-4 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-robin-navy">
              Submitted Company Registrations <span className="text-slate-400">({total})</span>
            </h2>
            <p className="text-sm text-slate-500">
              {visible.length === total
                ? "Everything you've submitted to Robin"
                : `Showing ${visible.length} of ${total}`}
            </p>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="rgr-search sm:w-64">
              <Search aria-hidden />
              <Input
                type="search"
                className={AI_FIELD}
                placeholder="Search company, BR or email"
                aria-label="Search submissions"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <button
              type="button"
              onClick={() => setSort((s) => (s === "new" ? "old" : "new"))}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-robin-navy/15 bg-white px-4 text-sm font-medium text-robin-navy transition-all hover:-translate-y-0.5 hover:border-robin-blue/40"
              aria-label={`Sort: ${sort === "new" ? "newest first" : "oldest first"}`}
            >
              <ArrowUpDown className="size-4" aria-hidden />
              {sort === "new" ? "Newest" : "Oldest"}
            </button>
          </div>
        </div>

        <div className="mt-4">
          <FilterPills value={filter} onChange={setFilter} options={filterOptions} label="Filter by status" />
        </div>

        <div className="mt-5">
          {appsLoading && total === 0 ? (
            <div className="space-y-3" role="status" aria-label="Loading submissions">
              <div className="ai-skeleton h-20" />
              <div className="ai-skeleton h-20" />
              <div className="ai-skeleton h-20" />
            </div>
          ) : total === 0 ? (
            <div className="space-y-4">
              <EmptyState icon={Inbox}>
                No company submissions yet. Start by adding your first company registration.
              </EmptyState>
              <div className="flex justify-center">
                <Button type="button" className="ai-cta ai-cta--sm px-6" onClick={() => go("add-submission")}>
                  <Plus className="size-4" aria-hidden /> Add New Submission
                </Button>
              </div>
            </div>
          ) : visible.length === 0 ? (
            <EmptyState icon={Search}>
              No submissions match your search or filter.{" "}
              <button
                type="button"
                className="font-semibold text-robin-blue hover:underline"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
              >
                Clear filters
              </button>
            </EmptyState>
          ) : (
            <>
              <div className="hidden grid-cols-[minmax(0,2.2fr)_minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)_8.5rem] gap-4 px-5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 lg:grid">
                <span>Company &amp; BR</span>
                <span>Company login Gmail</span>
                <span>Submitted</span>
                <span>Status</span>
                <span className="text-right">Actions</span>
              </div>
              <ul key={`${filter}-${sort}`} className="space-y-3">
                {visible.map((app, i) => {
                  const status = normalizeStatus(app.status);
                  const canEdit = status === "Pending";
                  const canDelete = status === "Pending" || status === "Rejected";
                  return (
                    <li
                      key={app.id}
                      className="rgr-row vf-row grid items-center gap-x-4 gap-y-3 p-4 pl-5 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)_8.5rem]"
                      style={{ "--i": Math.min(i, 12), "--accent": STATUS_META[status].accent } as CSSProperties}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="rgr-avatar" aria-hidden>
                          {app.company_name.trim().charAt(0).toUpperCase() || "C"}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-robin-navy" title={app.company_name}>
                            {app.company_name}
                          </p>
                          <p className="truncate font-mono text-xs text-slate-500">{app.br_number}</p>
                        </div>
                      </div>

                      <div className="min-w-0 text-xs text-slate-700">
                        <p className="flex items-center gap-1.5 truncate">
                          <Mail className="size-3.5 shrink-0 text-robin-blue" aria-hidden />
                          <span className="truncate">{app.company_email || app.rep_email}</span>
                        </p>
                        {app.contact_number && (
                          <p className="mt-0.5 flex items-center gap-1.5 truncate text-slate-500">
                            <Phone className="size-3.5 shrink-0" aria-hidden />
                            <span className="truncate">{app.contact_number}</span>
                          </p>
                        )}
                      </div>

                      <p
                        className="flex items-center gap-1.5 text-xs text-slate-500"
                        title={new Date(app.created_at).toLocaleString()}
                      >
                        <CalendarDays className="size-3.5 shrink-0" aria-hidden />
                        {timeAgo(app.created_at, now)}
                      </p>

                      <div>
                        <AppStatusPill status={status} />
                      </div>

                      <div className="flex items-center gap-1.5 lg:justify-end">
                        <button type="button" className="rgr-act" title="View details" aria-label={`View ${app.company_name}`} onClick={() => setPreviewApp(app)}>
                          <ExternalLink className="size-4" aria-hidden />
                        </button>
                        <button
                          type="button"
                          className="rgr-act"
                          data-locked={!canEdit}
                          title={canEdit ? "Edit submission" : "Editing locked"}
                          aria-label={`Edit ${app.company_name}${canEdit ? "" : " (locked)"}`}
                          onClick={() => void openEditModal(app)}
                        >
                          <Pencil className="size-4" aria-hidden />
                        </button>
                        <button
                          type="button"
                          className="rgr-act rgr-act--danger"
                          data-locked={!canDelete}
                          disabled={deletingId === app.id}
                          title={canDelete ? "Delete submission" : "Deleting locked"}
                          aria-label={`Delete ${app.company_name}${canDelete ? "" : " (locked)"}`}
                          onClick={() => void requestDelete(app)}
                        >
                          {deletingId === app.id ? (
                            <RefreshCw className="size-4 animate-spin" aria-hidden />
                          ) : (
                            <Trash2 className="size-4" aria-hidden />
                          )}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </Panel>

      {/* ---------- preview ---------- */}
      {previewApp && (
        <RegDialog
          title={previewApp.company_name}
          subtitle={`BR Number: ${previewApp.br_number}`}
          badge={<AppStatusPill status={previewApp.status} />}
          onClose={() => setPreviewApp(null)}
          footer={
            <>
              <Button type="button" variant="outline" className={AI_OUTLINE} onClick={() => setPreviewApp(null)}>
                Close
              </Button>
              {normalizeStatus(previewApp.status) === "Pending" && (
                <Button type="button" className="ai-cta ai-cta--sm px-5" onClick={() => void openEditModal(previewApp)}>
                  <Pencil className="size-4" aria-hidden /> Edit submission
                </Button>
              )}
            </>
          }
        >
          <div className="space-y-5">
            <StatusTrack steps={trackForApplication(previewApp.status)} />
            <p className="text-sm text-slate-500">{STATUS_META[normalizeStatus(previewApp.status)].hint}.</p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoTile label="Registered Office Address" value={previewApp.office_address || "Not provided"} />
              <InfoTile label="Company Contact Number" value={previewApp.contact_number || "Not provided"} />
              <InfoTile label="Company Login Email" value={previewApp.company_email || previewApp.rep_email} />
              <InfoTile label="Company Representative" value={`${previewApp.rep_name} (${previewApp.rep_role})`} />
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Submitted documents</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button type="button" className="rgr-doc" onClick={() => void openDocument(previewApp.rep_letter_url)}>
                  <span className="rgr-doc__icon" aria-hidden>
                    <FileText className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-robin-navy">Authorization Letter</span>
                    <span className="block text-xs text-slate-500">Open in a new tab</span>
                  </span>
                  <ExternalLink className="rgr-doc__go size-4 text-robin-blue" aria-hidden />
                </button>
                <button type="button" className="rgr-doc" onClick={() => void openDocument(previewApp.br_document_url)}>
                  <span className="rgr-doc__icon" aria-hidden>
                    <Building2 className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-robin-navy">Company BR</span>
                    <span className="block text-xs text-slate-500">Open in a new tab</span>
                  </span>
                  <ExternalLink className="rgr-doc__go size-4 text-robin-blue" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        </RegDialog>
      )}

      {/* ---------- edit ---------- */}
      {editingApp && (
        <RegDialog
          title="Edit Company Submission"
          subtitle={editingApp.company_name}
          size="lg"
          onClose={() => setEditingApp(null)}
          footer={
            <>
              <Button type="button" variant="outline" className={AI_OUTLINE} onClick={() => setEditingApp(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                form="registrar-edit-form"
                disabled={savingEdit}
                className={cn("ai-cta ai-cta--sm px-6", savingEdit && "ai-cta--busy")}
              >
                {savingEdit ? <Thinking text="Saving" /> : "Save Changes"}
              </Button>
            </>
          }
        >
          <form id="registrar-edit-form" onSubmit={handleSaveEdit} className="space-y-4">
            <Field>
              <Label htmlFor="editCompany">Legal Company Name *</Label>
              <Input id="editCompany" className={AI_FIELD} value={editCompanyName} onChange={(e) => setEditCompanyName(e.target.value)} required />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <Label htmlFor="editBr">BR Number *</Label>
                <Input id="editBr" className={AI_FIELD} value={editBrNumber} onChange={(e) => setEditBrNumber(e.target.value)} required />
              </Field>
              <Field>
                <Label htmlFor="editPhone">Company Contact Number *</Label>
                <Input id="editPhone" type="tel" className={AI_FIELD} value={editContactNumber} onChange={(e) => setEditContactNumber(e.target.value)} required />
              </Field>
            </div>
            <Field>
              <Label htmlFor="editOfficeAddress">Registered Office Address *</Label>
              <Input id="editOfficeAddress" className={AI_FIELD} value={editOfficeAddress} onChange={(e) => setEditOfficeAddress(e.target.value)} required />
            </Field>
            <Field>
              <Label htmlFor="editCompEmail">Company Gmail *</Label>
              <Input id="editCompEmail" type="email" className={AI_FIELD} value={editCompanyEmail} onChange={(e) => setEditCompanyEmail(e.target.value)} required />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <Label htmlFor="editRepName">Representative Name *</Label>
                <Input id="editRepName" className={AI_FIELD} value={editRepName} onChange={(e) => setEditRepName(e.target.value)} required />
              </Field>
              <Field>
                <Label htmlFor="editRepRole">Designation *</Label>
                <Input id="editRepRole" className={AI_FIELD} value={editRepRole} onChange={(e) => setEditRepRole(e.target.value)} required />
              </Field>
            </div>
          </form>
        </RegDialog>
      )}

      {/* ---------- locked / under review ---------- */}
      {reviewPopup && (
        <Modal
          icon={Info}
          title={reviewPopup.title}
          tone="warn"
          onClose={() => setReviewPopup(null)}
          actions={
            <Button type="button" className="ai-cta ai-cta--sm px-6" onClick={() => setReviewPopup(null)}>
              OK
            </Button>
          }
        >
          <p className="text-sm leading-relaxed text-slate-600">{reviewPopup.message}</p>
        </Modal>
      )}

      {/* ---------- delete confirmation ---------- */}
      {confirmDelete && (
        <Modal
          icon={Trash2}
          title="Delete this submission?"
          tone="danger"
          onClose={() => (deletingId ? undefined : setConfirmDelete(null))}
          actions={
            <>
              <Button type="button" variant="outline" className={AI_OUTLINE} disabled={deletingId !== null} onClick={() => setConfirmDelete(null)}>
                Keep it
              </Button>
              <Button
                type="button"
                disabled={deletingId !== null}
                className={cn("ai-cta ai-cta--sm ai-cta--danger px-6", deletingId && "ai-cta--busy-danger")}
                onClick={() => void doDelete(confirmDelete)}
              >
                {deletingId ? <Thinking text="Deleting" /> : "Delete submission"}
              </Button>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-slate-600">
            Are you sure you want to delete the submission for <strong className="text-robin-navy">{confirmDelete.company_name}</strong>? This
            can&apos;t be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
