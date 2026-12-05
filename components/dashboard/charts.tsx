"use client";

// Small SVG/HTML chart pieces for the company dashboard. No chart library:
// everything is drawn by hand so it can use Robin's own motion (see `.db-*` in globals.css).

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

const BLUE = "#0088eb";
const NAVY = "#0f3d8a";

// ---------------------------------------------------------------------------
// geometry
// ---------------------------------------------------------------------------

type Pt = [number, number];

/** Smooth line through the points (Catmull-Rom -> cubic Bezier), clamped to [minY, maxY]. */
function smoothPath(pts: Pt[], minY: number, maxY: number): string {
  if (pts.length === 0) return "";
  const clamp = (y: number) => Math.min(maxY, Math.max(minY, y));
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  const t = 0.18;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) * t;
    const c1y = clamp(p1[1] + (p2[1] - p0[1]) * t);
    const c2x = p2[0] - (p3[0] - p1[0]) * t;
    const c2y = clamp(p2[1] - (p3[1] - p1[1]) * t);
    d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d;
}

function niceMax(v: number): number {
  if (v <= 4) return 4;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 4, 5, 10]) {
    if (v <= m * pow) return m * pow;
  }
  return 10 * pow;
}

function safeId(raw: string) {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "");
}

// ---------------------------------------------------------------------------
// numbers
// ---------------------------------------------------------------------------

/** Counts up to `value` once on mount and whenever `value` changes. */
export function CountUp({
  value,
  decimals = 0,
  suffix = "",
  duration = 1100,
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  duration?: number;
}) {
  const [shown, setShown] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = fromRef.current;
    let raf = 0;
    let start: number | null = null;

    const tick = (t: number) => {
      if (start === null) start = t;
      const p = reduce ? 1 : Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4); // ease-out quart, close to the site's cubic-bezier(0.22,1,0.36,1)
      const next = from + (value - from) * eased;
      fromRef.current = next;
      setShown(next);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  const text = shown.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return (
    <span className="tabular-nums">
      {text}
      {suffix}
    </span>
  );
}

export function DeltaPill({
  pct,
  invert = false,
  fallback,
}: {
  /** null = nothing to compare with */
  pct: number | null;
  /** true when a decrease is good news (e.g. revoked letters) */
  invert?: boolean;
  /** text when pct is null (e.g. "New") */
  fallback?: string;
}) {
  if (pct === null) {
    return fallback ? (
      <span className="inline-flex items-center rounded-full bg-robin-blue/10 px-1.5 py-0.5 text-[11px] font-semibold text-robin-blue">
        {fallback}
      </span>
    ) : null;
  }
  const rounded = Math.round(Math.abs(pct) * 10) / 10;
  if (rounded === 0) {
    return <span className="text-[11px] font-semibold text-slate-400">0%</span>;
  }
  const up = pct > 0;
  const good = invert ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[11px] font-semibold",
        good ? "text-emerald-600" : "text-rose-600",
      )}
    >
      <Icon className="size-3" aria-hidden />
      {rounded}%
    </span>
  );
}

// ---------------------------------------------------------------------------
// panels & KPI cards
// ---------------------------------------------------------------------------

/** White glass card used by every dashboard block. */
export function Panel({
  className,
  children,
  delay = 0,
  as: Tag = "section",
}: {
  className?: string;
  children: ReactNode;
  /** ms, staggers the entrance */
  delay?: number;
  as?: "section" | "div";
}) {
  return (
    <Tag
      className={cn(
        "db-card anim-rise rounded-3xl border border-white/80 bg-white/85 shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md",
        className,
      )}
      style={{ "--delay": `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}

export function Sparkline({ data, color = BLUE }: { data: number[]; color?: string }) {
  const gid = safeId(useId());
  const W = 220;
  const H = 64;
  const padY = 6;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = max - min || 1;
  const pts: Pt[] = data.map((v, i) => [
    data.length === 1 ? W / 2 : (i / (data.length - 1)) * W,
    H - padY - ((v - min) / span) * (H - padY * 2),
  ]);
  const line = smoothPath(pts, padY, H - padY);
  const area = pts.length > 1 ? `${line} L${W},${H} L0,${H} Z` : "";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id={`${gid}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {area && <path d={area} fill={`url(#${gid}-fill)`} className="db-area-in" />}
      <path
        d={line}
        pathLength={1}
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="db-line"
      />
    </svg>
  );
}

export function KpiCard({
  label,
  icon,
  value,
  decimals,
  suffix,
  delta,
  invertDelta,
  deltaFallback,
  hint,
  spark,
  footer,
  delay = 0,
}: {
  label: string;
  icon: ReactNode;
  value: number;
  decimals?: number;
  suffix?: string;
  delta?: number | null;
  invertDelta?: boolean;
  deltaFallback?: string;
  /** small grey line under the number */
  hint?: string;
  spark?: number[];
  /** replaces the sparkline (e.g. a quota meter) */
  footer?: ReactNode;
  delay?: number;
}) {
  return (
    <Panel delay={delay} className="flex flex-col p-5" as="div">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-robin-navy/80">{label}</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p className="text-[1.9rem] font-bold leading-none tracking-tight text-slate-900">
              <CountUp value={value} decimals={decimals} suffix={suffix} />
            </p>
            {delta !== undefined && (
              <DeltaPill pct={delta} invert={invertDelta} fallback={deltaFallback} />
            )}
          </div>
          {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-robin-blue/10 text-robin-blue">
          {icon}
        </span>
      </div>
      <div className="mt-auto pt-4">
        {footer ?? (spark ? <Sparkline data={spark} /> : null)}
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// trend chart
// ---------------------------------------------------------------------------

export interface TrendSeries {
  name: string;
  color: string;
  values: number[];
  /** gradient under the line */
  area?: boolean;
  dashed?: boolean;
}

export function TrendChart({
  labels,
  series,
  ariaLabel = "Letters issued over time",
}: {
  labels: string[];
  series: TrendSeries[];
  ariaLabel?: string;
}) {
  const gid = safeId(useId());
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const W = 640;
  const H = 250;
  const L = 34;
  const R = 12;
  const T = 14;
  const B = 28;
  const innerW = W - L - R;
  const innerH = H - T - B;

  const rawMax = Math.max(1, ...series.flatMap((s) => s.values));
  const top = niceMax(rawMax);
  const n = labels.length;
  const x = (i: number) => (n === 1 ? L + innerW / 2 : L + (i / (n - 1)) * innerW);
  const y = (v: number) => T + innerH - (v / top) * innerH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * top);
  const labelEvery = Math.max(1, Math.ceil(n / 8));

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = wrapRef.current;
    if (!el || n === 0) return;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round(((px - L) / innerW) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, i)));
  }

  const tipLeft = hover === null ? 0 : (x(hover) / W) * 100;

  return (
    <div
      ref={wrapRef}
      className="relative touch-pan-y select-none"
      onPointerMove={onMove}
      onPointerLeave={() => setHover(null)}
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={ariaLabel}>
        <defs>
          {series.map((s, i) => (
            <linearGradient key={s.name} id={`${gid}-a${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.30" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>

        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={NAVY} strokeOpacity={i === 0 ? 0.18 : 0.07} strokeDasharray={i === 0 ? undefined : "3 5"} />
            <text x={L - 8} y={y(t) + 3.5} textAnchor="end" fontSize="10" fill="#64748b">
              {Number.isInteger(t) ? t : t.toFixed(1)}
            </text>
          </g>
        ))}

        {labels.map((lab, i) =>
          (i % labelEvery === 0 && n - 1 - i >= labelEvery / 2) || i === n - 1 ? (
            <text key={i} x={x(i)} y={H - 8} textAnchor={n > 1 && i === n - 1 ? "end" : "middle"} fontSize="10" fill="#64748b">
              {lab}
            </text>
          ) : null,
        )}

        {hover !== null && (
          <line x1={x(hover)} x2={x(hover)} y1={T} y2={T + innerH} stroke={BLUE} strokeOpacity="0.35" strokeDasharray="4 4" />
        )}

        {series.map((s, si) => {
          const pts: Pt[] = s.values.map((v, i) => [x(i), y(v)]);
          const line = smoothPath(pts, T, T + innerH);
          const area = s.area && pts.length > 1 ? `${line} L${x(n - 1)},${T + innerH} L${x(0)},${T + innerH} Z` : "";
          return (
            <g key={s.name}>
              {area && <path d={area} fill={`url(#${gid}-a${si})`} className="db-area-in" />}
              <path
                d={line}
                pathLength={1}
                fill="none"
                stroke={s.color}
                strokeWidth={s.area ? 3 : 2}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={s.dashed ? "5 5" : undefined}
                className={s.dashed ? "db-area-in" : "db-line"}
              />
              {hover !== null && (
                <circle cx={x(hover)} cy={y(s.values[hover] ?? 0)} r="5" fill="#fff" stroke={s.color} strokeWidth="2.5" />
              )}
            </g>
          );
        })}
      </svg>

      {hover !== null && (
        <div
          className="pointer-events-none absolute top-1 z-10 -translate-x-1/2 rounded-xl border border-white/80 bg-white/95 px-3 py-2 text-xs shadow-[0_10px_30px_rgba(15,61,138,0.18)]"
          style={{ left: `${Math.min(86, Math.max(14, tipLeft))}%` }}
        >
          <p className="mb-1 font-semibold text-robin-navy">{labels[hover]}</p>
          {series.map((s) => (
            <p key={s.name} className="flex items-center gap-1.5 text-slate-600">
              <span className="size-2 rounded-full" style={{ background: s.color }} />
              {s.name}
              <strong className="ml-auto pl-3 tabular-nums text-slate-900">{s.values[hover] ?? 0}</strong>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// ranking list (like "Brand Ranking" in the inspiration)
// ---------------------------------------------------------------------------

export function BarList({ items }: { items: { label: string; value: number; pct: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ol className="space-y-1">
      {items.map((it, i) => (
        <li
          key={it.label}
          className={cn(
            "vf-row grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-xl px-3 py-2.5 transition-colors",
            i === 0 ? "bg-robin-blue/10" : "hover:bg-robin-navy/5",
          )}
          style={{ "--i": i } as React.CSSProperties}
        >
          <span className="text-sm font-medium text-slate-400 tabular-nums">{i + 1}</span>
          <span className={cn("truncate text-sm", i === 0 ? "font-semibold text-robin-navy" : "text-slate-700")} title={it.label}>
            {it.label}
          </span>
          <span className="text-sm font-semibold tabular-nums text-slate-900">{it.pct.toFixed(1)}%</span>
          <span />
          <span className="col-span-2 block h-1.5 overflow-hidden rounded-full bg-robin-navy/8">
            <span
              className="db-bar block h-full rounded-full bg-linear-to-r from-robin-navy to-robin-blue"
              style={{ width: `${(it.value / max) * 100}%`, "--d": `${i * 90 + 200}ms` } as React.CSSProperties}
            />
          </span>
        </li>
      ))}
    </ol>
  );
}
