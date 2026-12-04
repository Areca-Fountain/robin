// Pure helpers for the company dashboard (no React, no Date.now()).
// Everything is derived from `me.recent` (the latest letters the API returns).

export type RangeKey = "7d" | "30d" | "3m" | "12m" | "all";

export const RANGES: { key: RangeKey; label: string; long: string }[] = [
  { key: "7d", label: "7D", long: "Last 7 days" },
  { key: "30d", label: "30D", long: "Last 30 days" },
  { key: "3m", label: "3M", long: "Last 13 weeks" },
  { key: "12m", label: "12M", long: "Last 12 months" },
  { key: "all", label: "All", long: "All time" },
];

export interface LetterLite {
  id: string;
  employeeName: string;
  position: string | null;
  workStatus: "active" | "resigned" | null;
  revokedAt: string | null;
  issuedAt: string;
}

export interface Bucket {
  start: number;
  end: number; // exclusive
  label: string;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function startOfDay(ts: number): Date {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

function dayLabel(d: Date): string {
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** Time buckets for a range, oldest first. `oldest` is only used by "all". */
export function buildBuckets(range: RangeKey, now: number, oldest: number | null): Bucket[] {
  const today = startOfDay(now);
  const out: Bucket[] = [];

  if (range === "7d" || range === "30d") {
    const n = range === "7d" ? 7 : 30;
    for (let i = n - 1; i >= 0; i--) {
      const s = addDays(today, -i);
      const e = addDays(s, 1);
      out.push({
        start: s.getTime(),
        end: e.getTime(),
        label: range === "7d" ? WEEKDAYS[s.getDay()] : dayLabel(s),
      });
    }
    return out;
  }

  if (range === "3m") {
    for (let i = 12; i >= 0; i--) {
      const e = addDays(today, 1 - i * 7);
      const s = addDays(e, -7);
      out.push({ start: s.getTime(), end: e.getTime(), label: dayLabel(s) });
    }
    return out;
  }

  // monthly buckets (12m / all)
  let months = 12;
  if (range === "all") {
    if (oldest === null) {
      months = 6;
    } else {
      const o = new Date(oldest);
      const diff = (today.getFullYear() - o.getFullYear()) * 12 + (today.getMonth() - o.getMonth()) + 1;
      months = Math.min(24, Math.max(6, diff));
    }
  }
  const showYear = months > 12;
  for (let i = months - 1; i >= 0; i--) {
    const s = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const e = new Date(today.getFullYear(), today.getMonth() - i + 1, 1);
    out.push({
      start: s.getTime(),
      end: e.getTime(),
      label: showYear ? `${MONTHS[s.getMonth()]} ${String(s.getFullYear()).slice(2)}` : MONTHS[s.getMonth()],
    });
  }
  return out;
}

/** The same range, shifted one full period into the past (for "vs previous period"). */
function previousBuckets(range: RangeKey, now: number): Bucket[] | null {
  if (range === "all") return null;
  const d = new Date(now);
  if (range === "12m") d.setMonth(d.getMonth() - 12);
  else d.setDate(d.getDate() - (range === "7d" ? 7 : range === "30d" ? 30 : 91));
  return buildBuckets(range, d.getTime(), null);
}

function ts(iso: string | null): number {
  if (!iso) return NaN;
  return new Date(iso).getTime();
}

function bucketIndex(buckets: Bucket[], t: number): number {
  if (Number.isNaN(t)) return -1;
  if (t < buckets[0].start || t >= buckets[buckets.length - 1].end) return -1;
  return buckets.findIndex((b) => t >= b.start && t < b.end);
}

export interface Totals {
  issued: number;
  revoked: number;
  active: number;
}

export interface PositionShare {
  label: string;
  value: number;
  pct: number;
}

export interface Overview {
  labels: string[];
  issued: number[];
  revoked: number[];
  active: number[];
  totals: Totals;
  /** null for "all" (nothing to compare with) */
  previous: Totals | null;
  positions: PositionShare[];
  rangeLetters: LetterLite[];
}

function countInto(letters: LetterLite[], buckets: Bucket[]) {
  const issued = new Array<number>(buckets.length).fill(0);
  const revoked = new Array<number>(buckets.length).fill(0);
  const active = new Array<number>(buckets.length).fill(0);
  for (const l of letters) {
    const i = bucketIndex(buckets, ts(l.issuedAt));
    if (i >= 0) {
      issued[i] += 1;
      if (!l.revokedAt && l.workStatus === "active") active[i] += 1;
    }
    const r = bucketIndex(buckets, ts(l.revokedAt));
    if (r >= 0) revoked[r] += 1;
  }
  return { issued, revoked, active };
}

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

export function computeOverview(letters: LetterLite[], range: RangeKey, now: number): Overview {
  let oldest: number | null = null;
  for (const l of letters) {
    const t = ts(l.issuedAt);
    if (!Number.isNaN(t) && (oldest === null || t < oldest)) oldest = t;
  }

  const buckets = buildBuckets(range, now, oldest);
  const cur = countInto(letters, buckets);
  const totals: Totals = { issued: sum(cur.issued), revoked: sum(cur.revoked), active: sum(cur.active) };

  const prevB = previousBuckets(range, now);
  let previous: Totals | null = null;
  if (prevB) {
    const p = countInto(letters, prevB);
    previous = { issued: sum(p.issued), revoked: sum(p.revoked), active: sum(p.active) };
  }

  const from = buckets[0].start;
  const to = buckets[buckets.length - 1].end;
  const rangeLetters = letters.filter((l) => {
    const t = ts(l.issuedAt);
    return !Number.isNaN(t) && t >= from && t < to;
  });

  // positions (case-insensitive grouping, keep the first spelling we see)
  const groups = new Map<string, { label: string; value: number }>();
  for (const l of rangeLetters) {
    const raw = (l.position ?? "").trim();
    const label = raw || "Unspecified";
    const key = label.toLowerCase();
    const g = groups.get(key);
    if (g) g.value += 1;
    else groups.set(key, { label, value: 1 });
  }
  const sorted = [...groups.values()].sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  const top = sorted.slice(0, 5);
  const rest = sorted.slice(5).reduce((n, g) => n + g.value, 0);
  if (rest > 0) top.push({ label: "Other roles", value: rest });
  const total = rangeLetters.length;
  const positions = top.map((g) => ({ ...g, pct: total ? (g.value / total) * 100 : 0 }));

  return {
    labels: buckets.map((b) => b.label),
    issued: cur.issued,
    revoked: cur.revoked,
    active: cur.active,
    totals,
    previous,
    positions,
    rangeLetters,
  };
}

/** % change vs the previous period. null = no baseline to compare with. */
export function pctChange(current: number, previous: number | null | undefined): number | null {
  if (previous === null || previous === undefined) return null;
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
}

// ---- CSV export -------------------------------------------------------------

function csvCell(v: string): string {
  // Neutralise spreadsheet formulas ("=", "+", "-", "@") in user-supplied text.
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function lettersToCsv(letters: LetterLite[]): string {
  const rows = [["Letter ID", "Employee", "Position", "Work status", "Issued", "Revoked"]];
  for (const l of letters) {
    rows.push([
      l.id,
      l.employeeName,
      l.position ?? "",
      l.revokedAt ? "Revoked" : (l.workStatus ?? ""),
      l.issuedAt,
      l.revokedAt ?? "",
    ]);
  }
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}
