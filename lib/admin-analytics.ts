// Pure helpers for the Robin admin overview (no React, no Date.now()).

import { buildBuckets, type Bucket, type RangeKey } from "@/lib/dashboard-analytics";

export interface AdminApplication {
  id: string;
  company_name: string;
  br_number: string;
  company_email?: string | null;
  rep_email: string;
  registrar_user_id?: string | null;
  status: string;
  subscription_plan?: string;
  created_at: string;
}

export interface AdminRegistrar {
  verification_status: string;
  subscription_plan: string;
}

export interface PlatformStats {
  /** null = the letters table could not be read */
  letters: {
    total: number;
    revoked: number;
    /** newest rows only, see the API route */
    recent: { companyId: string; issuedAt: string; revokedAt: string | null }[];
  } | null;
  /** paid PayHere orders, newest first. null = could not be read */
  payments: { amount: number; currency: string; paidAt: string }[] | null;
}

export const STATUSES = ["Verified", "Under Review", "Pending", "Rejected"] as const;
export type Status = (typeof STATUSES)[number];

/** Anything unknown or empty is treated as Pending, like the status badges do. */
export function normalStatus(s: string): Status {
  return (STATUSES as readonly string[]).includes(s) ? (s as Status) : "Pending";
}

function countIn(dates: (string | null)[], buckets: Bucket[]) {
  const out = new Array<number>(buckets.length).fill(0);
  for (const iso of dates) {
    if (!iso) continue;
    const t = new Date(iso).getTime();
    const i = buckets.findIndex((b) => t >= b.start && t < b.end);
    if (i >= 0) out[i] += 1;
  }
  return out;
}

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

/** One time series over the range, plus the total of the period before it (null for "all"). */
export function series(
  dates: (string | null)[],
  range: RangeKey,
  now: number,
  /** dates that decide where "all" starts, so several lines can share one axis */
  anchor: (string | null)[] = dates,
) {
  const valid = anchor.flatMap((d) => (d ? [new Date(d).getTime()] : [])).filter((t) => !Number.isNaN(t));
  const oldest = valid.length ? valid.reduce((a, b) => Math.min(a, b)) : null;
  const buckets = buildBuckets(range, now, oldest);
  const values = countIn(dates, buckets);
  let previous: number | null = null;
  if (range !== "all") {
    const d = new Date(now);
    if (range === "12m") d.setMonth(d.getMonth() - 12);
    else d.setDate(d.getDate() - (range === "7d" ? 7 : range === "30d" ? 30 : 91));
    previous = sum(countIn(dates, buildBuckets(range, d.getTime(), null)));
  }
  return {
    labels: buckets.map((b) => b.label),
    values,
    total: sum(values),
    previous,
    from: buckets[0].start,
    to: buckets[buckets.length - 1].end,
  };
}

export function timeAgo(iso: string, now: number): string {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (Number.isNaN(s)) return "";
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
