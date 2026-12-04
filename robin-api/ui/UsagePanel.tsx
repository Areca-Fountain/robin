"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, AlertTriangle, CalendarDays, RefreshCw } from "lucide-react";
import { useCompany } from "@/components/dashboard/CompanyProvider";
import { Button } from "@/components/ui/button";
import { BarList, KpiCard, Panel } from "@/components/dashboard/charts";
import { AI_OUTLINE, EmptyState, Notice, StatusPill } from "@/components/dashboard/ai-ui";

interface Usage {
  calls24h: number;
  errors24h: number;
  calls7d: number;
  byDay: { date: string; count: number }[];
  byEndpoint: { endpoint: string; count: number }[];
  byKey: { name: string; count: number }[];
  recent: { at: string; method: string; path: string; status: number; ms: number | null; key: string }[];
}

function statusTone(status: number) {
  return status >= 500 ? "bad" : status >= 400 ? "wait" : "ok";
}

/** Counts -> share of all calls, for the BarList */
function toShares(rows: { label: string; value: number }[]) {
  const total = rows.reduce((sum, r) => sum + r.value, 0) || 1;
  return rows.map((r) => ({ ...r, pct: (r.value / total) * 100 }));
}

export default function UsagePanel() {
  const { authFetch } = useCompany();
  const [usage, setUsage] = useState<Usage | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authFetch("/api/company/api-usage", {});
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not load usage.");
      setUsage(data as Usage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load usage.");
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const maxDay = Math.max(1, ...(usage?.byDay.map((d) => d.count) ?? [1]));

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="outline" className={AI_OUTLINE} onClick={() => void load()} disabled={loading}>
          <RefreshCw className={`mr-2 size-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
          {loading ? "Loading…" : "Refresh"}
        </Button>
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      {loading && !usage && (
        <div className="space-y-5" role="status" aria-label="Loading usage">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="ai-skeleton h-28" />
            <div className="ai-skeleton h-28" />
            <div className="ai-skeleton h-28" />
          </div>
          <div className="ai-skeleton h-56" />
        </div>
      )}

      {usage && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <KpiCard label="Calls, last 24 hours" icon={<Activity className="size-5" />} value={usage.calls24h} delay={40} />
            <KpiCard
              label="Errors, last 24 hours"
              icon={<AlertTriangle className="size-5" />}
              value={usage.errors24h}
              hint={usage.errors24h === 0 ? "All clear" : undefined}
              delay={100}
            />
            <KpiCard label="Calls, last 7 days" icon={<CalendarDays className="size-5" />} value={usage.calls7d} delay={160} />
          </div>

          <Panel delay={220} className="p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-robin-navy">Calls per day</h2>
            <div className="mt-5 flex h-40 items-end gap-2 sm:gap-3">
              {usage.byDay.map((d, i) => (
                <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[11px] font-medium tabular-nums text-slate-600">{d.count}</span>
                  <div
                    className="api-bar-up w-full rounded-t-xl bg-linear-to-t from-robin-navy to-robin-blue"
                    style={{ height: `${Math.max(3, (d.count / maxDay) * 100)}px`, "--d": `${i * 70 + 250}ms` } as React.CSSProperties}
                  />
                  <span className="text-[10px] text-slate-500">{d.date.slice(5)}</span>
                </div>
              ))}
            </div>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel delay={280} className="p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-robin-navy">Busiest endpoints</h2>
              <p className="mb-3 text-xs text-slate-500">Share of all calls</p>
              {usage.byEndpoint.length === 0 ? (
                <EmptyState icon={Activity}>No calls yet.</EmptyState>
              ) : (
                <BarList items={toShares(usage.byEndpoint.map((e) => ({ label: e.endpoint, value: e.count })))} />
              )}
            </Panel>
            <Panel delay={340} className="p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-robin-navy">By key</h2>
              <p className="mb-3 text-xs text-slate-500">Share of all calls</p>
              {usage.byKey.length === 0 ? (
                <EmptyState icon={Activity}>No calls yet.</EmptyState>
              ) : (
                <BarList items={toShares(usage.byKey.map((k) => ({ label: k.name, value: k.count })))} />
              )}
            </Panel>
          </div>

          <Panel delay={400} className="p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-robin-navy">Latest calls</h2>
            <p className="mb-3 text-xs text-slate-500">The 25 most recent. Letter ids are hidden on purpose.</p>
            {usage.recent.length === 0 ? (
              <EmptyState icon={Activity}>No calls yet. Try the Playground tab.</EmptyState>
            ) : (
              <ul className="divide-y divide-robin-navy/8">
                {usage.recent.map((r, i) => (
                  <li
                    key={`${r.at}-${i}`}
                    className="vf-row flex flex-wrap items-center justify-between gap-2 rounded-xl px-2 py-2.5 transition-colors hover:bg-robin-blue/5"
                    style={{ "--i": Math.min(i, 8) } as React.CSSProperties}
                  >
                    <div className="min-w-0">
                      <p className="break-all font-mono text-xs text-slate-800">
                        <span className={r.method === "GET" ? "font-bold text-emerald-700" : "font-bold text-robin-blue"}>{r.method}</span>{" "}
                        {r.path}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(r.at).toLocaleString()} · {r.key}
                        {r.ms !== null ? ` · ${r.ms} ms` : ""}
                      </p>
                    </div>
                    <StatusPill tone={statusTone(r.status)}>{r.status}</StatusPill>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
