"use client";

// Robin admin: Overview & Analytics. Built from the same pieces as the company dashboard
// (components/dashboard/charts.tsx) so both portals share branding and motion.

import { useState } from "react";
import { Building2, Clock, Download, FileText, UserCheck } from "lucide-react";
import { BarList, CountUp, KpiCard, Panel, TrendChart } from "@/components/dashboard/charts";
import { RANGES, pctChange, type RangeKey } from "@/lib/dashboard-analytics";
import {
  STATUSES,
  normalStatus,
  series,
  timeAgo,
  type AdminApplication,
  type AdminRegistrar,
  type PlatformStats,
  type Status,
} from "@/lib/admin-analytics";
import { cn } from "@/lib/utils";

const STATUS_COLOR: Record<Status, string> = {
  Verified: "#10b981",
  "Under Review": "#0088eb",
  Pending: "#f59e0b",
  Rejected: "#f43f5e",
};

const STATUS_PILL: Record<Status, string> = {
  Verified: "bg-emerald-100 text-emerald-800",
  "Under Review": "bg-robin-blue/10 text-robin-navy",
  Pending: "bg-amber-100 text-amber-800",
  Rejected: "bg-rose-100 text-rose-700",
};

const GLASS_BUTTON =
  "inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/85 px-4 py-2 text-sm font-medium text-robin-navy shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white disabled:pointer-events-none disabled:opacity-50";

function Title({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-robin-navy">{title}</h2>
      <p className="text-sm text-slate-500">{sub}</p>
    </div>
  );
}

function Empty({ children }: { children: string }) {
  return (
    <p className="mt-4 rounded-2xl border border-dashed border-robin-navy/15 px-4 py-10 text-center text-sm text-slate-600">
      {children}
    </p>
  );
}

function Meter({ label, value, total, delay }: { label: string; value: number; total: number; delay: number }) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-xs text-slate-500">
        <span>{label}</span>
        <span className="font-semibold tabular-nums text-robin-navy">
          {value} / {total}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-robin-navy/10">
        <div
          className="db-bar h-full rounded-full bg-linear-to-r from-robin-navy to-robin-blue"
          style={{ width: `${total ? (value / total) * 100 : 0}%`, "--d": `${delay}ms` } as React.CSSProperties}
        />
      </div>
    </div>
  );
}

function StatusDonut({ counts }: { counts: Record<Status, number> }) {
  const total = STATUSES.reduce((n, s) => n + counts[s], 0);
  return (
    <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row xl:flex-col 2xl:flex-row">
      <div className="relative size-40 shrink-0">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
          <circle cx="60" cy="60" r="48" fill="none" stroke="#0f3d8a" strokeOpacity="0.08" strokeWidth="14" />
          <g className="anim-donut">
            {STATUSES.map((s, i) => {
              if (!counts[s]) return null;
              const share = (counts[s] / total) * 100;
              const offset = (STATUSES.slice(0, i).reduce((n, k) => n + counts[k], 0) / total) * 100;
              return (
                <circle
                  key={s}
                  cx="60" cy="60" r="48" fill="none"
                  stroke={STATUS_COLOR[s]} strokeWidth="14"
                  pathLength={100}
                  strokeDasharray={`${Math.max(0.5, share - (share < 100 ? 1 : 0))} 100`}
                  strokeDashoffset={-offset}
                />
              );
            })}
          </g>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-slate-900">
            <CountUp value={total} />
          </span>
          <span className="text-xs text-slate-500">companies</span>
        </div>
      </div>
      <ul className="w-full space-y-1">
        {STATUSES.map((s, i) => (
          <li key={s} className="vf-row flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm hover:bg-robin-navy/5" style={{ "--i": i } as React.CSSProperties}>
            <span className="size-2.5 rounded-full" style={{ background: STATUS_COLOR[s] }} />
            <span className="text-slate-700">{s}</span>
            <span className="ml-auto font-semibold tabular-nums text-slate-900">{counts[s]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminOverview({
  applications,
  registrars,
  platform,
  loading,
  busyId,
  onInspect,
  onApprove,
  onOpenQueue,
  onOpenRegistrars,
}: {
  applications: AdminApplication[];
  registrars: AdminRegistrar[];
  platform: PlatformStats | null;
  loading: boolean;
  /** application currently being updated */
  busyId: string | null;
  onInspect: (id: string) => void;
  onApprove: (id: string) => void;
  onOpenQueue: () => void;
  onOpenRegistrars: () => void;
}) {
  const [range, setRange] = useState<RangeKey>("30d");
  // Rendered only in the browser (behind RoleGate), so reading the clock here is safe.
  const [now] = useState(() => Date.now());

  if (loading && !platform) {
    return (
      <div role="status" aria-label="Loading analytics" className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-3xl bg-white/70" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-3xl bg-white/70" />
      </div>
    );
  }
  if (!platform) {
    return <Empty>Analytics are unavailable. Use Refresh to try again.</Empty>;
  }

  const letters = platform.letters;
  const rangeLong = RANGES.find((r) => r.key === range)?.long ?? "";
  const compare = range !== "all";

  const subs = series(applications.map((a) => a.created_at), range, now);
  // Both chart lines share one axis: "all" starts at the oldest record of either.
  const allDates = [...applications.map((a) => a.created_at), ...(letters?.recent.map((l) => l.issuedAt) ?? [])];
  const frame = series(allDates, range, now);
  const line = (dates: string[]) => series(dates, range, now, allDates).values;
  const letterSeries = letters ? series(letters.recent.map((l) => l.issuedAt), range, now, allDates) : null;

  const counts: Record<Status, number> = { Verified: 0, "Under Review": 0, Pending: 0, Rejected: 0 };
  for (const a of applications) counts[normalStatus(a.status)] += 1;
  const queue = applications.filter((a) => ["Pending", "Under Review"].includes(normalStatus(a.status)));

  const kyc = (s: string) => registrars.filter((r) => r.verification_status === s).length;
  const premiumCompanies = applications.filter((a) => a.subscription_plan === "Premium").length;
  const premiumRegistrars = registrars.filter((r) => r.subscription_plan === "Premium").length;
  const viaRegistrar = applications.filter((a) => a.registrar_user_id).length;

  // most active companies in the selected period
  const names = new Map(applications.map((a) => [a.id, a.company_name]));
  const perCompany = new Map<string, number>();
  for (const l of letters?.recent ?? []) {
    const t = new Date(l.issuedAt).getTime();
    if (t >= frame.from && t < frame.to) perCompany.set(l.companyId, (perCompany.get(l.companyId) ?? 0) + 1);
  }
  const companyTotal = [...perCompany.values()].reduce((a, b) => a + b, 0);
  const ranked = [...perCompany.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const seen = new Map<string, number>();
  const topCompanies = ranked.map(([id, value]) => {
    const base = names.get(id) ?? "Unknown company";
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return { label: n > 1 ? `${base} (${n})` : base, value, pct: (value / companyTotal) * 100 };
  });

  const revenue = new Map<string, number>();
  for (const p of platform.payments ?? []) {
    const t = new Date(p.paidAt).getTime();
    if (range === "all" || (t >= subs.from && t < subs.to)) {
      revenue.set(p.currency, (revenue.get(p.currency) ?? 0) + p.amount);
    }
  }
  const revenueText = platform.payments
    ? [...revenue].map(([c, v]) => `${c} ${v.toLocaleString(undefined, { minimumFractionDigits: 2 })}`).join(" · ") || "USD 0.00"
    : "Unavailable";

  const newest = [...applications].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5);
  const capped = letters !== null && letters.total > letters.recent.length;

  function exportCsv() {
    const cell = (v: string) => {
      const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows = [["Company", "BR number", "Status", "Plan", "Source", "Submitted"]];
    for (const a of applications) {
      const t = new Date(a.created_at).getTime();
      if (t < subs.from || t >= subs.to) continue;
      rows.push([a.company_name, a.br_number, normalStatus(a.status), a.subscription_plan || "Free", a.registrar_user_id ? "Registrar" : "Direct", a.created_at]);
    }
    const blob = new Blob([rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `robin-submissions-${range}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-5">
      <div className="anim-rise flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-robin-navy">Overview &amp; Analytics</h1>
          <p className="mt-1 text-sm text-slate-600">Companies, registrars and letters across the whole Robin platform.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Date range" className="inline-flex rounded-full border border-white/80 bg-white/85 p-1 shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                role="radio"
                aria-checked={range === r.key}
                title={r.long}
                onClick={() => setRange(r.key)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-300",
                  range === r.key ? "bg-robin-navy text-white shadow-[0_6px_16px_rgba(15,61,138,0.35)]" : "text-robin-navy hover:bg-robin-navy/5",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={exportCsv} disabled={subs.total === 0} className={GLASS_BUTTON}>
            <Download className="size-4" aria-hidden /> Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Company Submissions"
          icon={<Building2 className="size-5" />}
          value={subs.total}
          delta={compare ? pctChange(subs.total, subs.previous) : undefined}
          deltaFallback="New"
          hint={`${rangeLong} · ${applications.length} in total`}
          spark={subs.values}
          delay={80}
        />
        <KpiCard
          label="Letters Issued"
          icon={<FileText className="size-5" />}
          value={letterSeries?.total ?? 0}
          delta={compare && letterSeries && !capped ? pctChange(letterSeries.total, letterSeries.previous) : undefined}
          deltaFallback="New"
          hint={letters ? `${rangeLong} · ${letters.total.toLocaleString()} in total · ${letters.revoked} revoked` : "Letter data unavailable"}
          spark={letterSeries?.values}
          delay={160}
        />
        <KpiCard
          label="Awaiting Review"
          icon={<Clock className="size-5" />}
          value={queue.length}
          hint="Company submissions, right now"
          delay={240}
          footer={<Meter label="Already under review" value={counts["Under Review"]} total={queue.length} delay={400} />}
        />
        <KpiCard
          label="Registrars"
          icon={<UserCheck className="size-5" />}
          value={registrars.length}
          hint={`${kyc("Pending")} KYC pending, right now`}
          delay={320}
          footer={<Meter label="KYC verified" value={kyc("Verified")} total={registrars.length} delay={500} />}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <Panel delay={200} className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <Title title="Platform Activity" sub={`New submissions and letters issued · ${rangeLong.toLowerCase()}`} />
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-robin-blue" /> Letters</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-robin-navy" /> Submissions</span>
            </div>
          </div>
          <div className="mt-4">
            <TrendChart
              key={range}
              ariaLabel="Letters issued and company submissions over time"
              labels={frame.labels}
              series={[
                ...(letters ? [{ name: "Letters", color: "#0088eb", values: line(letters.recent.map((l) => l.issuedAt)), area: true }] : []),
                { name: "Submissions", color: "#0f3d8a", values: line(applications.map((a) => a.created_at)), dashed: true },
              ]}
            />
          </div>
          {capped && <p className="mt-3 text-[11px] text-slate-400">Letter charts use the latest {letters.recent.length.toLocaleString()} letters.</p>}
        </Panel>

        <Panel delay={280} className="p-5 sm:p-6">
          <Title title="Verification Status" sub="All company submissions" />
          <StatusDonut counts={counts} />
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <Panel delay={320} className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <Title title={`Review Queue (${queue.length})`} sub="Pending and under-review companies" />
            <button type="button" onClick={onOpenQueue} className={GLASS_BUTTON}>Open full queue</button>
          </div>
          {queue.length === 0 ? (
            <Empty>All company submissions have been reviewed.</Empty>
          ) : (
            <ul className="mt-3 divide-y divide-robin-navy/10">
              {queue.slice(0, 5).map((a, i) => (
                <li key={a.id} className="vf-row flex flex-col gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-robin-blue/5 sm:flex-row sm:items-center sm:justify-between" style={{ "--i": i } as React.CSSProperties}>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">{a.company_name}</span>
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", STATUS_PILL[normalStatus(a.status)])}>{normalStatus(a.status)}</span>
                    </p>
                    <p className="truncate text-xs text-slate-500">BR {a.br_number} · {a.company_email || a.rep_email} · {timeAgo(a.created_at, now)}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => onInspect(a.id)} className="rounded-full border border-robin-navy/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-robin-navy transition-colors hover:bg-robin-blue/10">Inspect docs</button>
                    <button type="button" disabled={busyId === a.id} onClick={() => onApprove(a.id)} className="rounded-full bg-linear-to-r from-robin-navy to-robin-blue px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0_8px_18px_rgba(0,136,235,0.3)] transition-transform hover:-translate-y-0.5 disabled:opacity-50">
                      {busyId === a.id ? "Saving…" : "Approve"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel delay={380} className="p-5 sm:p-6">
          <Title title="Top Companies" sub={`Letters issued · ${rangeLong.toLowerCase()}`} />
          {!letters ? <Empty>Letter data unavailable.</Empty> : topCompanies.length === 0 ? <Empty>No letters in this period.</Empty> : (
            <div className="mt-3"><BarList key={range} items={topCompanies} /></div>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel delay={420} className="flex flex-col p-5 sm:p-6">
          <Title title="Plans & Revenue" sub="Premium accounts and paid orders" />
          <div className="mt-4 space-y-4">
            <Meter label="Premium companies" value={premiumCompanies} total={applications.length} delay={500} />
            <Meter label="Premium registrars" value={premiumRegistrars} total={registrars.length} delay={600} />
          </div>
          <div className="vf-shine mt-5 rounded-2xl bg-linear-to-br from-robin-navy to-robin-blue p-4 text-white">
            <p className="text-xs text-white/80">PayHere revenue · {rangeLong.toLowerCase()}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{revenueText}</p>
          </div>
        </Panel>

        <Panel delay={480} className="p-5 sm:p-6">
          <Title title="Onboarding Source" sub="How companies joined" />
          <div className="mt-4 space-y-4">
            <Meter label="Direct sign-up" value={applications.length - viaRegistrar} total={applications.length} delay={550} />
            <Meter label="Via registrar" value={viaRegistrar} total={applications.length} delay={650} />
          </div>
          <div className="mt-5 border-t border-robin-navy/10 pt-4">
            <p className="text-sm font-semibold text-robin-navy">Registrar KYC</p>
            <p className="mt-1 text-xs text-slate-500">
              {kyc("Verified")} verified · {kyc("Pending")} pending · {kyc("Rejected")} rejected · {kyc("Unverified")} unverified
            </p>
            <button type="button" onClick={onOpenRegistrars} className="mt-2 text-sm font-medium text-robin-blue hover:underline">Review registrars</button>
          </div>
        </Panel>

        <Panel delay={540} className="p-5 sm:p-6">
          <Title title="Latest Submissions" sub="Newest companies first" />
          {newest.length === 0 ? <Empty>No submissions yet.</Empty> : (
            <ol className="mt-3 space-y-1">
              {newest.map((a, i) => (
                <li key={a.id} className="vf-row flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-robin-navy/5" style={{ "--i": i } as React.CSSProperties}>
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: STATUS_COLOR[normalStatus(a.status)] }} title={normalStatus(a.status)} />
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{a.company_name}</span>
                  <span className="shrink-0 text-xs text-slate-400">{timeAgo(a.created_at, now)}</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </div>
  );
}
