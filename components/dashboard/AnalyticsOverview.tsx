"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, FileText, ShieldCheck, UserCheck, Users } from "lucide-react";
import type { Me } from "@/components/dashboard/CompanyProvider";
import { BarList, KpiCard, Panel, TrendChart } from "@/components/dashboard/charts";
import {
  RANGES,
  computeOverview,
  lettersToCsv,
  pctChange,
  type RangeKey,
} from "@/lib/dashboard-analytics";
import { cn } from "@/lib/utils";

/** The API only sends this many of the newest letters (see app/api/dashboard/me/route.ts). */
const RECENT_CAP = 250;

export default function AnalyticsOverview({ me }: { me: Me }) {
  const [range, setRange] = useState<RangeKey>("30d");
  // Rendered only after `me` has loaded in the browser, so reading the clock here is safe.
  const [now] = useState(() => Date.now());

  const ov = useMemo(() => computeOverview(me.recent, range, now), [me.recent, range, now]);
  const rangeLong = RANGES.find((r) => r.key === range)?.long ?? "";
  const compare = range !== "all";

  // letters issued in this period that have not been revoked since
  const revokedOfIssued = ov.rangeLetters.filter((l) => l.revokedAt).length;
  const validPct = ov.totals.issued ? ((ov.totals.issued - revokedOfIssued) / ov.totals.issued) * 100 : 100;

  const free = me.company.subscriptionPlan === "Free";
  const limit = me.company.freeLetterLimit || 5;
  const quotaPct = Math.min(100, (me.stats.letters / limit) * 100);

  function exportCsv() {
    const blob = new Blob([lettersToCsv(ov.rangeLetters)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `robin-letters-${range}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-5">
      {/* title + range + export */}
      <div className="anim-rise flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-robin-navy">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track how {me.company.name} issues, verifies and manages service letters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="radiogroup"
            aria-label="Date range"
            className="inline-flex rounded-full border border-white/80 bg-white/85 p-1 shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md"
          >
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
                  range === r.key
                    ? "bg-robin-navy text-white shadow-[0_6px_16px_rgba(15,61,138,0.35)]"
                    : "text-robin-navy hover:bg-robin-navy/5",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={ov.rangeLetters.length === 0}
            className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/85 px-4 py-2 text-sm font-medium text-robin-navy shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white disabled:pointer-events-none disabled:opacity-50"
          >
            <Download className="size-4" aria-hidden />
            Export CSV
          </button>
        </div>
      </div>

      {!me.company.verified && (
        <p className="anim-rise rounded-2xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-sm text-amber-900" style={{ "--delay": "60ms" } as React.CSSProperties}>
          Your company is <strong>{me.company.status.toLowerCase()}</strong>. You can already issue
          letters, but anyone who scans them will see &quot;Not verified&quot; until Robin&apos;s
          team approves the company.{" "}
          <Link href="/dashboard/verification" className="font-medium underline">
            See status
          </Link>
        </p>
      )}

      {/* KPI row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Letters Issued"
          icon={<FileText className="size-5" />}
          value={ov.totals.issued}
          delta={compare ? pctChange(ov.totals.issued, ov.previous?.issued) : undefined}
          deltaFallback="New"
          hint={compare ? `${rangeLong} · vs previous period` : `${me.stats.letters.toLocaleString()} issued in total`}
          spark={ov.issued}
          delay={80}
        />
        <KpiCard
          label="Active Employees"
          icon={<UserCheck className="size-5" />}
          value={ov.totals.active}
          delta={compare ? pctChange(ov.totals.active, ov.previous?.active) : undefined}
          deltaFallback="New"
          hint="Issued in this period and still employed"
          spark={ov.active}
          delay={160}
        />
        <KpiCard
          label="Valid Letters"
          icon={<ShieldCheck className="size-5" />}
          value={validPct}
          decimals={validPct % 1 === 0 ? 0 : 1}
          suffix="%"
          hint={`${revokedOfIssued} of ${ov.totals.issued} letters revoked`}
          delay={240}
          footer={
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
                <span>Not revoked</span>
                <span className="font-semibold tabular-nums text-robin-navy">{ov.totals.revoked} revocations</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-robin-navy/10">
                <div
                  className="db-bar h-full rounded-full bg-linear-to-r from-robin-navy to-robin-blue"
                  style={{ width: `${validPct}%`, "--d": "400ms" } as React.CSSProperties}
                />
              </div>
            </div>
          }
        />
        <KpiCard
          label="Team & Formats"
          icon={<Users className="size-5" />}
          value={me.stats.teamMembers}
          hint={`${me.stats.generatedFormats} of ${me.stats.formats} formats ready`}
          delay={320}
          footer={
            free ? (
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
                  <span>Free quota</span>
                  <span className="font-semibold tabular-nums text-robin-navy">
                    {me.stats.letters} / {limit}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-robin-navy/10">
                  <div
                    className="db-bar h-full rounded-full bg-linear-to-r from-robin-navy to-robin-blue"
                    style={{ width: `${quotaPct}%`, "--d": "500ms" } as React.CSSProperties}
                  />
                </div>
              </div>
            ) : (
              <p className="rounded-xl bg-robin-blue/10 px-3 py-2 text-xs font-medium text-robin-navy">
                Premium plan · unlimited letters
              </p>
            )
          }
        />
      </div>

      {/* trend + ranking */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <Panel delay={200} className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-robin-navy">Issuance Trend</h2>
              <p className="text-sm text-slate-500">Letters issued and revoked · {rangeLong.toLowerCase()}</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-robin-blue" /> Issued
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-rose-500" /> Revoked
              </span>
            </div>
          </div>
          <div className="mt-4">
            {ov.rangeLetters.length === 0 && ov.totals.revoked === 0 ? (
              <div className="flex h-56 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-robin-navy/15 text-center">
                <p className="text-sm text-slate-600">No letters in this period yet.</p>
                <Link href="/dashboard/issue" className="text-sm font-medium text-robin-blue hover:underline">
                  Issue a service letter
                </Link>
              </div>
            ) : (
              <TrendChart
                key={range}
                labels={ov.labels}
                series={[
                  { name: "Issued", color: "#0088eb", values: ov.issued, area: true },
                  { name: "Revoked", color: "#f43f5e", values: ov.revoked, dashed: true },
                ]}
              />
            )}
          </div>
          {me.recent.length >= RECENT_CAP && (
            <p className="mt-3 text-[11px] text-slate-400">Based on your latest {RECENT_CAP} letters.</p>
          )}
        </Panel>

        <Panel delay={280} className="p-5 sm:p-6">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-robin-navy">Top Positions</h2>
              <p className="text-sm text-slate-500">Share of letters by role</p>
            </div>
          </div>
          {ov.positions.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-robin-navy/15 px-4 py-10 text-center text-sm text-slate-500">
              Positions appear here once you issue letters.
            </p>
          ) : (
            <BarList key={range} items={ov.positions} />
          )}
        </Panel>
      </div>
    </div>
  );
}
