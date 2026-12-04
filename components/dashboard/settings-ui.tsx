"use client";

// Presentational pieces for Account Settings. Logic stays in app/dashboard/settings/page.tsx;
// the motion lives in `.st-*` / `.ai-*` / `.vf-*` in globals.css.

import { useEffect, useState, type ReactNode } from "react";
import { Eye, EyeOff, type LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AI_FIELD, Field } from "@/components/dashboard/ai-ui";
import { cn } from "@/lib/utils";

/** Glass card with an icon bubble, title, optional badge and action. Rises in with a stagger. */
export function SettingsSection({
  icon: Icon,
  title,
  description,
  badge,
  action,
  delay = 0,
  tone = "blue",
  className,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  badge?: ReactNode;
  action?: ReactNode;
  delay?: number;
  tone?: "blue" | "warn" | "danger";
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn("ai-card anim-rise relative p-5 sm:p-6", className)}
      style={{ "--delay": `${delay}ms` } as React.CSSProperties}
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span className={cn("st-icon", tone === "warn" && "st-icon--warn", tone === "danger" && "st-icon--danger")}>
            <Icon className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-semibold text-robin-navy">{title}</h2>
              {badge}
            </div>
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** Slides its content open / closed instead of popping. Closed content is inert. */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className={cn("st-collapse", open && "st-collapse--open")} inert={!open} aria-hidden={!open}>
      <div>{children}</div>
    </div>
  );
}

/** Read-only label + value tile. */
export function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="st-tile min-w-0">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-0.5 break-all text-sm font-semibold text-robin-navy">{value}</p>
    </div>
  );
}

/** Password input with a show / hide eye. */
export function PasswordField({
  id,
  label,
  hint,
  value,
  onChange,
  placeholder,
  autoComplete,
  required,
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <Field>
      <Label htmlFor={id}>
        {label}
        {hint && <span className="text-xs font-normal text-slate-400">{hint}</span>}
      </Label>
      <div className="relative">
        <Input
          id={id}
          type={show ? "text" : "password"}
          className={cn(AI_FIELD, "pr-12")}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          required={required}
        />
        <button
          type="button"
          className="st-eye"
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          onClick={() => setShow((v) => !v)}
        >
          {show ? <EyeOff key="off" className="vf-check-pop size-4" /> : <Eye key="on" className="vf-check-pop size-4" />}
        </button>
      </div>
    </Field>
  );
}

const STRENGTH = [
  { label: "Too short", color: "#ef4444" },
  { label: "Weak", color: "#ef4444" },
  { label: "Fair", color: "#f59e0b" },
  { label: "Good", color: "#0088eb" },
  { label: "Strong", color: "#10b981" },
];

function scorePassword(p: string) {
  if (!p) return 0;
  if (p.length < 6) return 0;
  let s = 1;
  if (p.length >= 10) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p) && p.length >= 8) s++;
  return Math.min(s, 4);
}

/** Four segments that fill in as the new password gets stronger. */
export function StrengthMeter({ password }: { password: string }) {
  const score = scorePassword(password);
  const info = STRENGTH[score];
  return (
    <div className="space-y-1.5" aria-live="polite">
      <div className="flex gap-1.5" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="st-seg"
            data-on={password.length > 0 && i < Math.max(score, 1)}
            style={{ "--i": i, "--seg": info.color } as React.CSSProperties}
          />
        ))}
      </div>
      <p className="text-xs text-slate-500">
        {password ? (
          <>
            Strength: <span className="font-semibold" style={{ color: info.color }}>{info.label}</span>
          </>
        ) : (
          "Use at least 6 characters. Longer is stronger."
        )}
      </p>
    </div>
  );
}

/** Centered dialog: backdrop fades, panel springs in, Escape closes. */
export function Modal({
  icon: Icon,
  title,
  tone = "warn",
  onClose,
  actions,
  children,
}: {
  icon: LucideIcon;
  title: string;
  tone?: "warn" | "danger";
  onClose: () => void;
  actions: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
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
          "st-modal w-full max-w-md space-y-4 rounded-[1.75rem] border bg-white p-6 shadow-[0_24px_60px_rgba(15,61,138,0.28)]",
          tone === "danger" ? "border-red-200" : "border-amber-200",
        )}
      >
        <div className="flex items-start gap-3.5">
          <span
            className={cn(
              "ai-danger-icon grid size-11 shrink-0 place-items-center rounded-full",
              tone === "danger" ? "bg-red-100 text-red-600" : "bg-amber-100 text-amber-600 [animation-name:none]",
            )}
          >
            <Icon className="size-5" aria-hidden />
          </span>
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-robin-navy">{title}</h3>
            {children}
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-2.5 pt-2">{actions}</div>
      </div>
    </div>
  );
}
