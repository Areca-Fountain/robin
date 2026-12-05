"use client";

// Admin: Manage Users & Plans. Presentation only; plan changes call the handlers
// passed in from app/manage-applications/page.tsx. Same kit as the other admin sections.

import { useState, type CSSProperties } from "react";
import { Building2, Crown, Search, UserCheck, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CountUp, Panel } from "@/components/dashboard/charts";
import { AI_FIELD, EmptyState } from "@/components/dashboard/ai-ui";
import { StatusBadge } from "@/components/admin/CompanySubmissions";
import { cn } from "@/lib/utils";

type Plan = "Free" | "Premium";

export interface UserRegistrar {
  user_id: string;
  full_name: string;
  contact_number: string;
  private_address: string;
  verification_status: string;
  subscription_plan: string;
}

export interface UserCompany {
  id: string;
  company_name: string;
  br_number: string;
  company_email?: string | null;
  rep_email: string;
  wallet_address: string;
  status: string;
  subscription_plan?: string;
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

/** Free | Premium switch with a sliding thumb. Clicking the other side changes the plan. */
function PlanSwitch({ plan, busy, onChange }: { plan: Plan; busy: boolean; onChange: (p: Plan) => void }) {
  const premium = plan === "Premium";
  return (
    <div
      role="radiogroup"
      aria-label="Subscription plan"
      className={cn("relative grid h-10 w-48 grid-cols-2 rounded-full bg-robin-navy/10 p-1", busy && "opacity-60")}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-linear-to-r from-robin-navy to-robin-blue shadow-[0_8px_18px_rgba(0,136,235,0.35)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
          premium && "translate-x-full",
        )}
      />
      {(["Free", "Premium"] as const).map((p) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={plan === p}
          disabled={busy || plan === p}
          onClick={() => onChange(p)}
          className={cn(
            "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full text-sm font-semibold transition-colors duration-300",
            plan === p ? "text-white" : "text-robin-navy hover:text-robin-blue",
          )}
        >
          {p === "Premium" && <Crown className="size-3.5" aria-hidden />}
          {p}
        </button>
      ))}
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, delay }: { icon: typeof Users; label: string; value: number; sub: string; delay: number }) {
  return (
    <Panel delay={delay} className="flex items-center gap-4 p-5">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-robin-navy to-robin-blue text-white shadow-[0_8px_20px_rgba(0,136,235,0.35)]">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="text-3xl font-bold leading-tight text-slate-900">
          <CountUp value={value} />
        </p>
        <p className="text-xs text-slate-500">{sub}</p>
      </div>
    </Panel>
  );
}

export default function ManageUsers({
  registrars,
  companies,
  updatingRegistrarId,
  updatingCompanyId,
  onRegistrarPlan,
  onCompanyPlan,
}: {
  registrars: UserRegistrar[];
  companies: UserCompany[];
  updatingRegistrarId: string | null;
  updatingCompanyId: string | null;
  onRegistrarPlan: (r: UserRegistrar, plan: Plan) => void;
  onCompanyPlan: (c: UserCompany, plan: Plan) => void;
}) {
  const [tab, setTab] = useState<"registrars" | "companies">("registrars");
  const [query, setQuery] = useState("");
  const q = query.toLowerCase();

  const premiumReg = registrars.filter((r) => r.subscription_plan === "Premium").length;
  const premiumCo = companies.filter((c) => c.subscription_plan === "Premium").length;

  const regs = registrars.filter((r) => `${r.full_name} ${r.contact_number} ${r.user_id}`.toLowerCase().includes(q));
  const cos = companies.filter((c) =>
    `${c.company_name} ${c.br_number} ${c.company_email ?? ""} ${c.rep_email}`.toLowerCase().includes(q),
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={UserCheck} label="Registrars" value={registrars.length} sub={`${registrars.length - premiumReg} on Free`} delay={0} />
        <Stat icon={Crown} label="Premium registrars" value={premiumReg} sub="Unlimited submissions" delay={60} />
        <Stat icon={Building2} label="Company accounts" value={companies.length} sub={`${companies.length - premiumCo} on Free`} delay={120} />
        <Stat icon={Crown} label="Premium companies" value={premiumCo} sub="Active premium plan" delay={180} />
      </div>

      <Panel delay={200} className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-2" role="tablist" aria-label="Account type">
          {(
            [
              ["registrars", "Registrars", registrars.length],
              ["companies", "Companies", companies.length],
            ] as const
          ).map(([id, label, n]) => {
            const on = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(id)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-all duration-300",
                  on
                    ? "bg-linear-to-r from-robin-navy to-robin-blue font-semibold text-white shadow-[0_10px_24px_rgba(0,136,235,0.35)]"
                    : "border border-robin-navy/15 bg-white font-medium text-robin-navy hover:-translate-y-0.5 hover:bg-robin-blue/10",
                )}
              >
                {label}
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums", on ? "bg-white/25" : "bg-robin-blue/10 text-robin-blue")}>{n}</span>
              </button>
            );
          })}
        </div>
        <div className="relative w-full lg:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-robin-blue" aria-hidden />
          <Input
            placeholder={tab === "registrars" ? "Search name, phone or ID…" : "Search company, BR number or Gmail…"}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={cn(AI_FIELD, "!pl-11")}
            aria-label="Search accounts"
          />
        </div>
      </Panel>

      <Panel delay={260} className="p-4 sm:p-6">
        {tab === "registrars" ? (
          <>
            <h2 className="text-lg font-semibold text-robin-navy">Registered registrars &amp; subscription plans ({regs.length})</h2>
            <p className="mt-1 text-sm text-slate-500">Free allows up to 5 submissions; Premium ($10/mo) is unlimited.</p>
            <div className="mt-5" key={`r-${query}`}>
              {regs.length === 0 ? (
                <EmptyState icon={Users}>{registrars.length === 0 ? "No registrars registered yet." : "No registrars match your search."}</EmptyState>
              ) : (
                <ul className="space-y-3">
                  {regs.map((r, i) => (
                    <li key={r.user_id} className="vf-row group flex flex-col gap-4 rounded-2xl border border-robin-navy/10 bg-white/70 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-robin-blue/30 hover:shadow-[0_14px_34px_rgba(15,61,138,0.12)] xl:flex-row xl:items-center" style={{ "--i": Math.min(i, 12) } as CSSProperties}>
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-linear-to-br from-robin-navy to-robin-blue text-sm font-bold text-white shadow-[0_8px_20px_rgba(0,136,235,0.3)] transition-transform duration-300 group-hover:scale-105">
                          {initials(r.full_name || "Registrar")}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-robin-navy">{r.full_name || "Registrar"}</p>
                          <p className="font-mono text-xs text-slate-400">{r.user_id.slice(0, 12)}…</p>
                          <p className="truncate text-xs text-slate-600">
                            {r.contact_number || "-"}
                            <span className="mx-1.5 text-slate-300">•</span>
                            {r.private_address || "-"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 xl:justify-end">
                        <StatusBadge status={r.verification_status} />
                        <PlanSwitch
                          plan={r.subscription_plan === "Premium" ? "Premium" : "Free"}
                          busy={updatingRegistrarId === r.user_id}
                          onChange={(p) => onRegistrarPlan(r, p)}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : (
          <>
            <h2 className="text-lg font-semibold text-robin-navy">System company accounts ({cos.length})</h2>
            <p className="mt-1 text-sm text-slate-500">Companies registered directly or onboarded by registrars, with their active plan.</p>
            <div className="mt-5" key={`c-${query}`}>
              {cos.length === 0 ? (
                <EmptyState icon={Building2}>{companies.length === 0 ? "No company accounts yet." : "No companies match your search."}</EmptyState>
              ) : (
                <ul className="space-y-3">
                  {cos.map((c, i) => (
                    <li key={c.id} className="vf-row group flex flex-col gap-4 rounded-2xl border border-robin-navy/10 bg-white/70 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-robin-blue/30 hover:shadow-[0_14px_34px_rgba(15,61,138,0.12)] xl:flex-row xl:items-center" style={{ "--i": Math.min(i, 12) } as CSSProperties}>
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-robin-navy to-robin-blue text-sm font-bold text-white shadow-[0_8px_20px_rgba(0,136,235,0.3)] transition-transform duration-300 group-hover:scale-105">
                          {initials(c.company_name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-robin-navy">{c.company_name}</p>
                          <p className="font-mono text-xs text-slate-500">{c.br_number}</p>
                          <p className="truncate text-xs text-slate-600">{c.company_email || c.rep_email}</p>
                          <code className="mt-1 inline-block rounded-md bg-robin-navy/5 px-2 py-0.5 text-[11px] text-slate-600">
                            {c.wallet_address ? `${c.wallet_address.slice(0, 16)}…` : "Wallet not connected"}
                          </code>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 xl:justify-end">
                        <StatusBadge status={c.status} />
                        <PlanSwitch
                          plan={c.subscription_plan === "Premium" ? "Premium" : "Free"}
                          busy={updatingCompanyId === c.id}
                          onChange={(p) => onCompanyPlan(c, p)}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}
