"use client";

// Presentational pieces shared by the registrar portal sections.
// Logic stays in app/registrar/page.tsx and components/registrar/sections/*;
// the motion lives in `.rgr-*` (and the `.ai-*` / `.vf-*` / `.db-*` blocks) in globals.css.

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import {
  BadgeCheck,
  Check,
  Clock3,
  ScanSearch,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AppStatus, Feedback } from "@/components/registrar/types";

// ---------------------------------------------------------------------------
// status
// ---------------------------------------------------------------------------

export const STATUS_META: Record<
  AppStatus,
  { label: string; accent: string; pill: string; icon: LucideIcon; hint: string }
> = {
  Pending: {
    label: "Pending",
    accent: "#f59e0b",
    pill: "bg-amber-100 text-amber-800 [--dot:#f59e0b]",
    icon: Clock3,
    hint: "Waiting for Robin's team to pick it up",
  },
  "Under Review": {
    label: "Under Review",
    accent: "#0088eb",
    pill: "bg-sky-100 text-sky-800 [--dot:#0088eb]",
    icon: ScanSearch,
    hint: "Robin's team is checking the BR and letter",
  },
  Verified: {
    label: "Verified",
    accent: "#10b981",
    pill: "bg-emerald-100 text-emerald-800 [--dot:#10b981]",
    icon: BadgeCheck,
    hint: "Company dashboard is unlocked",
  },
  Rejected: {
    label: "Rejected",
    accent: "#ef4444",
    pill: "bg-red-100 text-red-700 [--dot:#ef4444]",
    icon: XCircle,
    hint: "Delete it and submit a corrected application",
  },
};

export const STATUS_ORDER: AppStatus[] = ["Pending", "Under Review", "Verified", "Rejected"];

/** Anything unknown is shown as Pending, same as the old table did. */
export function normalizeStatus(status: string): AppStatus {
  return status in STATUS_META ? (status as AppStatus) : "Pending";
}

export function AppStatusPill({ status }: { status: string }) {
  const s = normalizeStatus(status);
  const meta = STATUS_META[s];
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold", meta.pill)}>
      <span
        className={cn("size-2 rounded-full bg-(--dot)", (s === "Pending" || s === "Under Review") && "vf-halo")}
        aria-hidden
      />
      {meta.label}
    </span>
  );
}

// ---------------------------------------------------------------------------
// layout bits
// ---------------------------------------------------------------------------

/** Style helper for the staggered entrance (reads --delay in `.anim-rise`). */
export const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

/** Rounded filter chips with a live count. Scrolls sideways on small screens. */
export function FilterPills<T extends string>({
  value,
  onChange,
  options,
  label = "Filter",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string; count: number }[];
  label?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="rgr-scroll flex max-w-full gap-1 overflow-x-auto rounded-full border border-white/80 bg-white/85 p-1 shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md"
    >
      {options.map((o) => {
        const active = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.id)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-300",
              active
                ? "bg-robin-navy text-white shadow-[0_6px_16px_rgba(15,61,138,0.35)]"
                : "text-robin-navy hover:bg-robin-navy/5",
            )}
          >
            {o.label}
            <span
              key={o.count}
              className={cn(
                "rgr-bump rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
                active ? "bg-white/20 text-white" : "bg-robin-blue/10 text-robin-blue",
              )}
            >
              {o.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Circular quota meter. `used / limit`; pass limit = null for unlimited (gold ring). */
export function QuotaRing({ used, limit, size = 132 }: { used: number; limit: number | null; size?: number }) {
  const r = 52;
  const frac = limit ? Math.min(1, used / limit) : 1;
  const full = limit !== null && used >= limit;
  const stroke = limit === null ? "url(#rgr-gold)" : full ? "#ef4444" : "url(#rgr-blue)";
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
        <defs>
          <linearGradient id="rgr-blue" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0f3d8a" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
          <linearGradient id="rgr-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#b45309" />
            <stop offset="55%" stopColor="#f5c542" />
            <stop offset="100%" stopColor="#fff3b0" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(15,61,138,0.1)" strokeWidth="10" />
        <circle
          key={`${used}-${limit}`}
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="10"
          strokeLinecap="round"
          pathLength={1}
          className="rgr-ring"
          style={{ "--off": 1 - frac } as CSSProperties}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <p className="text-2xl font-bold leading-none tracking-tight text-robin-navy tabular-nums">
          {used}
          <span className="text-sm font-semibold text-slate-400">{limit === null ? "" : ` / ${limit}`}</span>
        </p>
        <p className="mt-1 text-[11px] font-medium text-slate-500">{limit === null ? "unlimited" : "submissions"}</p>
      </div>
    </div>
  );
}

type TrackState = "done" | "active" | "todo" | "bad";

/** Submitted > Under review > Decision. Same look as the company Account Verification page. */
export function StatusTrack({ steps }: { steps: { label: string; state: TrackState }[] }) {
  return (
    <ol className="vf-fade grid grid-cols-1 gap-4 rounded-2xl border border-robin-blue/15 bg-robin-blue/5 p-4 sm:grid-cols-3 sm:gap-2 sm:p-5">
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        return (
          <li
            key={s.label}
            className="vf-row relative flex items-center gap-3 sm:flex-col sm:text-center"
            style={{ "--i": i } as CSSProperties}
            aria-current={s.state === "active" ? "step" : undefined}
          >
            {!last && (
              <span
                aria-hidden
                className="absolute left-[calc(50%+1.5rem)] right-[calc(-50%+1.5rem)] top-[0.95rem] hidden h-0.5 bg-robin-navy/15 sm:block"
              >
                <span
                  className={cn("ai-rail block h-full w-full origin-left", s.state === "done" ? "bg-emerald-500" : "bg-transparent")}
                  style={{ transform: `scaleX(${s.state === "done" ? 1 : 0})` }}
                />
              </span>
            )}
            <span className="relative grid size-[1.9rem] shrink-0 place-items-center">
              {s.state === "active" && <span className="vf-halo absolute inset-0 rounded-full" aria-hidden />}
              {s.state === "done" ? (
                <span className="vf-check-pop grid size-full place-items-center rounded-full bg-emerald-500 text-white">
                  <Check className="size-4" strokeWidth={3} />
                </span>
              ) : s.state === "bad" ? (
                <span className="vf-check-pop grid size-full place-items-center rounded-full bg-red-500 text-white">
                  <X className="size-4" strokeWidth={3} />
                </span>
              ) : s.state === "active" ? (
                <span className="size-full animate-spin rounded-full border-[3px] border-robin-blue/25 border-t-robin-blue" />
              ) : (
                <span className="size-full rounded-full border-2 border-robin-navy/20 bg-white" />
              )}
            </span>
            <span
              className={cn(
                "text-sm transition-colors duration-300",
                s.state === "done" && "text-emerald-700",
                s.state === "active" && "font-semibold text-robin-navy",
                s.state === "todo" && "text-slate-400",
                s.state === "bad" && "font-semibold text-red-600",
              )}
            >
              {s.label}
              {s.state === "active" && <span className="vf-dots" aria-hidden />}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Track for one company submission. */
export function trackForApplication(status: string) {
  const s = normalizeStatus(status);
  return [
    { label: "Submitted", state: "done" as TrackState },
    { label: "Robin team review", state: (s === "Pending" ? "active" : "done") as TrackState },
    {
      label: s === "Verified" ? "Verified" : s === "Rejected" ? "Rejected" : "Decision",
      state: (s === "Verified" ? "done" : s === "Rejected" ? "bad" : "todo") as TrackState,
    },
  ];
}

// ---------------------------------------------------------------------------
// dialog + toast
// ---------------------------------------------------------------------------

/** Wide dialog for the preview and edit forms. Backdrop fades, panel springs in, Escape closes. */
export function RegDialog({
  title,
  subtitle,
  badge,
  size = "lg",
  onClose,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  size?: "md" | "lg";
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="st-backdrop fixed inset-0 z-[80] flex items-center justify-center bg-robin-navy/40 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "st-modal flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[1.75rem] border border-white/80 bg-white shadow-[0_24px_60px_rgba(15,61,138,0.28)]",
          size === "lg" ? "max-w-2xl" : "max-w-lg",
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-robin-navy/10 bg-linear-to-r from-robin-blue/8 to-transparent px-6 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-xl font-bold text-robin-navy">{title}</h2>
            {subtitle && <p className="mt-0.5 truncate text-xs text-slate-500">{subtitle}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {badge}
            <button
              ref={closeRef}
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="grid size-9 place-items-center rounded-full text-robin-navy transition-all hover:rotate-90 hover:bg-robin-navy/5"
            >
              <X className="size-5" />
            </button>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2.5 border-t border-robin-navy/10 px-6 py-4">{footer}</footer>}
      </div>
    </div>
  );
}

/** Slides in bottom-right, shows a countdown line, closes itself. Errors stay longer. */
export function Toast({ feedback, onClose }: { feedback: NonNullable<Feedback>; onClose: () => void }) {
  const ok = feedback.type === "success";
  const ms = ok ? 7000 : 12000;

  useEffect(() => {
    const t = setTimeout(onClose, ms);
    return () => clearTimeout(t);
  }, [feedback, ms, onClose]);

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[90] flex justify-end sm:inset-x-auto sm:right-6 sm:bottom-6">
      <div
        key={feedback.text}
        role={ok ? "status" : "alert"}
        className={cn(
          "rgr-toast pointer-events-auto relative w-full max-w-md overflow-hidden rounded-2xl border bg-white p-4 pr-11 shadow-[0_18px_44px_rgba(15,61,138,0.25)]",
          ok ? "border-emerald-300" : "border-red-300",
        )}
      >
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "vf-check-pop grid size-8 shrink-0 place-items-center rounded-full text-white",
              ok ? "bg-linear-to-br from-emerald-500 to-emerald-400" : "bg-linear-to-br from-red-500 to-rose-400",
            )}
          >
            {ok ? <Check className="size-4" strokeWidth={3} /> : <X className="size-4" strokeWidth={3} />}
          </span>
          <p className={cn("pt-1 text-sm leading-snug", ok ? "text-emerald-900" : "text-red-800")}>{feedback.text}</p>
        </div>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onClose}
          className="absolute right-2.5 top-2.5 grid size-7 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="size-4" />
        </button>
        <span
          aria-hidden
          className={cn("rgr-toast__timer absolute inset-x-0 bottom-0 h-1", ok ? "bg-emerald-500" : "bg-red-500")}
          style={{ "--dur": `${ms}ms` } as CSSProperties}
        />
      </div>
    </div>
  );
}

/** "3 days ago", falling back to the date for anything older than a month. */
export function timeAgo(iso: string, now: number) {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const days = Math.floor((now - t) / 86_400_000);
  if (days < 1) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
