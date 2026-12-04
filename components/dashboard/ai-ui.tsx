"use client";

// Presentational pieces for "Generate with Robin AI" (page + bulk section).
// Logic stays in app/dashboard/ai/page.tsx; the motion lives in `.ai-*` / `.vf-*` in globals.css.

import { useState, type ReactNode } from "react";
import { Check, Copy, FileText, Layers, Sparkles, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Same glass card as the dashboard, without hover lift. Pass to <Card className=...>. */
export const AI_CARD = "ai-card anim-rise";
/** Class for <Input>, <select> and <textarea>. */
export const AI_FIELD = "ai-field";

// ---------------------------------------------------------------------------

/** Page title with the animated Robin orb. `actions` sits on the right (mode switch, buttons...). */
export function PageHero({
  icon: Icon = Sparkles,
  title,
  subtitle,
  actions,
}: {
  icon?: LucideIcon;
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <div className="anim-rise flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-4">
        <div className="ai-orb" aria-hidden>
          <span className="ai-orb__ring" />
          <span className="ai-orb__core">
            <Icon className="size-6" />
          </span>
          <span className="ai-spark" style={{ top: "-4px", right: "4px", "--d": "0s", "--fx": "6px", "--fy": "-8px" } as React.CSSProperties} />
          <span className="ai-spark" style={{ bottom: "2px", left: "-8px", "--d": "1.1s", "--fx": "-6px", "--fy": "-6px" } as React.CSSProperties} />
          <span className="ai-spark" style={{ bottom: "-6px", right: "-2px", "--d": "2s", "--fx": "5px", "--fy": "6px" } as React.CSSProperties} />
        </div>
        <div className="min-w-0">
          <h1 className="ai-gradient-text text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{subtitle}</p>
        </div>
      </div>
      {actions}
    </div>
  );
}

/** Two-option switch with a sliding pill. */
export function ModeSwitch({
  mode,
  onMode,
  busy,
  singleLabel = "Single Letter",
  bulkLabel,
}: {
  mode: "single" | "bulk";
  onMode: (m: "single" | "bulk") => void;
  busy: boolean;
  singleLabel?: string;
  bulkLabel: string;
}) {
  return (
    <div
      role="tablist"
      aria-label="Letter mode"
      className="relative grid w-full grid-cols-2 rounded-full border border-white/80 bg-white/85 p-1 shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md sm:w-auto"
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-linear-to-r from-robin-navy to-robin-blue shadow-[0_8px_20px_rgba(0,136,235,0.35)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.3,0.64,1)]",
          mode === "bulk" && "translate-x-full",
        )}
      />
      {(
        [
          { key: "single", label: singleLabel, icon: FileText },
          { key: "bulk", label: bulkLabel, icon: Layers },
        ] as const
      ).map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={mode === key}
          disabled={busy}
          onClick={() => onMode(key)}
          className={cn(
            "relative z-10 inline-flex items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-colors duration-300 disabled:opacity-60",
            mode === key ? "text-white" : "text-robin-navy hover:text-robin-blue",
          )}
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}

export function AiHero({
  mode,
  onMode,
  busy,
  isPremium,
}: {
  mode: "single" | "bulk";
  onMode: (m: "single" | "bulk") => void;
  busy: boolean;
  isPremium: boolean;
}) {
  return (
    <PageHero
      title="Generate with Robin AI"
      subtitle="Issue service letters with a short AI-written sentence, single or in bulk."
      actions={<ModeSwitch mode={mode} onMode={onMode} busy={busy} bulkLabel={isPremium ? "Bulk Generate" : "Bulk (Premium)"} />}
    />
  );
}

/** Rounded outline button classes for <Button variant="outline">. */
export const AI_OUTLINE = "h-10 rounded-full border-robin-navy/20 px-5 text-robin-navy hover:bg-robin-blue/10";

/** Small status pill with a dot. */
export function StatusPill({ tone, children }: { tone: "ok" | "wait" | "off" | "bad"; children: ReactNode }) {
  const t = {
    ok: "bg-emerald-100 text-emerald-800 [--dot:#10b981]",
    wait: "bg-amber-100 text-amber-800 [--dot:#f59e0b]",
    off: "bg-slate-100 text-slate-600 [--dot:#94a3b8]",
    bad: "bg-red-100 text-red-700 [--dot:#ef4444]",
  }[tone];
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold", t)}>
      <span className={cn("size-2 rounded-full bg-(--dot)", tone !== "off" && "vf-halo")} aria-hidden />
      {children}
    </span>
  );
}

/** Quota meter used on the Issue page banner. */
export function QuotaBar({ used, limit }: { used: number; limit: number }) {
  const pct = Math.min(100, (used / limit) * 100);
  return (
    <div className="h-2 overflow-hidden rounded-full bg-robin-navy/10">
      <div className="db-bar h-full rounded-full bg-linear-to-r from-robin-navy to-robin-blue" style={{ width: `${pct}%`, "--d": "400ms" } as React.CSSProperties} />
    </div>
  );
}

// ---------------------------------------------------------------------------

export function StepCard({
  n,
  title,
  description,
  done = false,
  delay = 0,
  children,
}: {
  n: number;
  title: string;
  description?: string;
  done?: boolean;
  delay?: number;
  children: ReactNode;
}) {
  return (
    <section
      className="ai-card anim-rise relative p-5 sm:p-6"
      style={{ "--delay": `${delay}ms` } as React.CSSProperties}
    >
      <header className="flex items-start gap-4">
        <span className={cn("ai-num", done && "ai-num--done")}>
          {done ? <Check key="done" className="vf-check-pop size-4" strokeWidth={3} /> : n}
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-robin-navy">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
        </div>
      </header>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function Notice({
  tone,
  children,
}: {
  tone: "error" | "warn" | "ok" | "info";
  children: ReactNode;
}) {
  const styles = {
    error: "border-red-300 bg-red-50 text-red-800",
    warn: "border-amber-300 bg-amber-50 text-amber-900",
    ok: "border-emerald-300 bg-emerald-50 text-emerald-900",
    info: "border-robin-blue/25 bg-robin-blue/5 text-robin-navy",
  }[tone];
  return (
    <p
      role={tone === "error" ? "alert" : undefined}
      className={cn("vf-fade rounded-2xl border px-4 py-3 text-sm", styles)}
    >
      {children}
    </p>
  );
}

/** Label + helper for a form field. */
export function Field({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("space-y-1.5", className)}>{children}</div>;
}

export function ToggleRow({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-700">
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="ai-switch" aria-hidden />
      {children}
    </label>
  );
}

/** Label for the main button while Robin AI is writing. */
export function Thinking({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Sparkles className="size-4 animate-pulse" aria-hidden />
      {text}
      <span className="inline-flex items-center gap-1" aria-hidden>
        <span className="ai-dot" style={{ "--d": "0s" } as React.CSSProperties} />
        <span className="ai-dot" style={{ "--d": "0.15s" } as React.CSSProperties} />
        <span className="ai-dot" style={{ "--d": "0.3s" } as React.CSSProperties} />
      </span>
    </span>
  );
}

// ---------------------------------------------------------------------------

/** Vertical stepper for the PDF -> sign -> confirm chain. `current` = index of the running step. */
export function ChainStepper({ steps, current }: { steps: { key: string; label: string }[]; current: number }) {
  return (
    <ol className="vf-fade rounded-2xl border border-robin-blue/15 bg-robin-blue/5 p-4 sm:p-5">
      {steps.map((s, i) => {
        const state = i < current ? "done" : i === current ? "active" : "todo";
        const last = i === steps.length - 1;
        return (
          <li key={s.key} className="relative flex gap-4 pb-5 last:pb-0" aria-current={state === "active" ? "step" : undefined}>
            {!last && (
              <span className="absolute left-[0.95rem] top-8 bottom-0 w-0.5 -translate-x-1/2 bg-robin-navy/15" aria-hidden>
                <span
                  className="ai-rail block h-full w-full bg-emerald-500"
                  style={{ transform: `scaleY(${state === "done" ? 1 : 0})` }}
                />
              </span>
            )}
            <span className="relative grid size-[1.9rem] shrink-0 place-items-center">
              {state === "active" && <span className="vf-halo absolute inset-0 rounded-full" aria-hidden />}
              {state === "done" ? (
                <span className="vf-check-pop grid size-full place-items-center rounded-full bg-emerald-500 text-white">
                  <Check className="size-4" strokeWidth={3} />
                </span>
              ) : state === "active" ? (
                <span className="size-full animate-spin rounded-full border-[3px] border-robin-blue/25 border-t-robin-blue" />
              ) : (
                <span className="size-full rounded-full border-2 border-robin-navy/20 bg-white" />
              )}
            </span>
            <span
              className={cn(
                "pt-1 text-sm transition-colors duration-300",
                state === "done" && "text-emerald-700",
                state === "active" && "font-semibold text-robin-navy",
                state === "todo" && "text-slate-400",
              )}
            >
              {s.label}
              {state === "active" && <span className="vf-dots" aria-hidden />}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// ---------------------------------------------------------------------------

const BURST = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  const r = 70 + (i % 3) * 16;
  return { x: Math.round(Math.cos(a) * r), y: Math.round(Math.sin(a) * r), c: ["#0088eb", "#38bdf8", "#10b981", "#0f3d8a"][i % 4], d: (i % 5) * 40 };
});

/** Big check that pops in with a ripple and a little burst. */
export function SuccessBadge() {
  return (
    <div className="relative mx-auto grid size-24 place-items-center">
      <span className="vf-ripple absolute inset-0 rounded-full bg-emerald-400/40" aria-hidden />
      <span className="vf-ripple absolute inset-0 rounded-full bg-emerald-400/30" style={{ animationDelay: "0.35s" }} aria-hidden />
      {BURST.map((p, i) => (
        <span
          key={i}
          aria-hidden
          className="vf-particle absolute left-1/2 top-1/2 size-2 rounded-full"
          style={{ background: p.c, "--x": `${p.x}px`, "--y": `${p.y}px`, animationDelay: `${0.25 + p.d / 1000}s` } as React.CSSProperties}
        />
      ))}
      <span className="vf-badge-pop grid size-20 place-items-center rounded-full bg-linear-to-br from-emerald-500 to-emerald-400 text-white shadow-[0_14px_34px_rgba(16,185,129,0.5)]">
        <Check className="size-10" strokeWidth={3} />
      </span>
    </div>
  );
}

export function LoadingCards() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading formats">
      <div className="ai-skeleton h-36" />
      <div className="ai-skeleton h-80" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// API console pieces (robin-api/ui/*)
// ---------------------------------------------------------------------------

/** Sliding-pill switch for 2 or more tabs. Same look as ModeSwitch. */
export function TabSwitch<T extends string>({
  tabs,
  value,
  onChange,
  label = "Sections",
}: {
  tabs: { id: T; label: string; icon: LucideIcon }[];
  value: T;
  onChange: (id: T) => void;
  label?: string;
}) {
  const n = tabs.length;
  const index = Math.max(0, tabs.findIndex((t) => t.id === value));
  return (
    <div
      role="tablist"
      aria-label={label}
      className="relative grid w-full rounded-full border border-white/80 bg-white/85 p-1 shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md lg:w-auto"
      style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 rounded-full bg-linear-to-r from-robin-navy to-robin-blue shadow-[0_8px_20px_rgba(0,136,235,0.35)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.3,0.64,1)]"
        style={{ width: `calc((100% - 0.5rem) / ${n})`, transform: `translateX(${index * 100}%)` }}
      />
      {tabs.map(({ id, label: text, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={cn(
            "relative z-10 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 py-2.5 text-xs font-medium leading-none transition-colors duration-300 sm:px-5 sm:text-sm",
            value === id ? "text-white" : "text-robin-navy hover:text-robin-blue",
          )}
        >
          <Icon className="hidden size-4 shrink-0 sm:block" aria-hidden />
          {text}
        </button>
      ))}
    </div>
  );
}

/** Dark code / response block with a copy button. `copyText` overrides what gets copied. */
export function CodeBlock({
  children,
  copyText,
  title,
  className,
}: {
  children: string;
  copyText?: string;
  title?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(copyText ?? children);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the text is still selectable */
    }
  }
  return (
    <div className="api-code">
      <div className="api-code__bar">
        <span className="flex items-center gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-rose-400/80" />
          <span className="size-2.5 rounded-full bg-amber-300/80" />
          <span className="size-2.5 rounded-full bg-emerald-400/80" />
        </span>
        {title && <span className="truncate text-[11px] font-medium text-sky-200/70">{title}</span>}
        <button type="button" onClick={() => void copy()} className="api-code__copy" aria-label="Copy to clipboard">
          {copied ? <Check key="ok" className="vf-check-pop size-3.5" strokeWidth={3} /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className={cn("overflow-auto p-4 text-xs leading-relaxed text-sky-50", className)}>{children}</pre>
    </div>
  );
}

/** Soft empty state with a floating icon. */
export function EmptyState({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="vf-fade flex flex-col items-center gap-3 rounded-2xl border border-dashed border-robin-blue/25 bg-robin-blue/5 px-4 py-8 text-center text-sm text-slate-600">
      <span className="vf-bob grid size-11 place-items-center rounded-full bg-white text-robin-blue shadow-[0_6px_16px_rgba(0,136,235,0.2)]">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="max-w-sm">{children}</p>
    </div>
  );
}
