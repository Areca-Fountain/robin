"use client";

// App shell for the Robin admin panel. Same look as the company dashboard shell
// (components/dashboard/DashboardShell.tsx): floating glass sidebar + slim top bar.

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, LogOut, Menu, RefreshCw, Rocket, Network, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AdminNavItem<T extends string> {
  id: T;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

const LINKS = [
  { href: "/admin/midnight", label: "Deploy Midnight contract", icon: Rocket },
  { href: "/admin/midnight/issuers", label: "Midnight issuers", icon: Network },
];

export default function AdminShell<T extends string>({
  items,
  active,
  onSelect,
  email,
  loading,
  onRefresh,
  onSignOut,
  title,
  overlays,
  children,
}: {
  items: AdminNavItem<T>[];
  /** null on sub-pages (e.g. /admin/midnight) where a route link is the active item */
  active: T | null;
  onSelect: (id: T) => void;
  email: string;
  loading: boolean;
  onRefresh: () => void;
  onSignOut: () => void;
  /** breadcrumb override for sub-pages */
  title?: string;
  /** modals: kept outside the animated page so `position: fixed` covers the whole screen */
  overlays?: ReactNode;
  children: ReactNode;
}) {
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname();
  const current = title ?? items.find((i) => i.id === active)?.label;

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawer(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawer]);

  const sidebar = (
    <div className="flex h-full min-h-0 flex-col">
      <Link href="/" aria-label="Robin home" className="mx-auto inline-block rounded-xl pt-0.5 transition-transform duration-300 hover:scale-[1.03]">
        <Image src="/robin-logo.png" alt="Robin – Leave with Impact" width={896} height={343} priority className="h-14 w-auto" />
      </Link>

      <div className="mt-4 rounded-2xl bg-robin-navy/5 px-3 py-2.5">
        <p className="text-sm font-semibold text-robin-navy">Robin Admin</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
          <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
          <span className="truncate" title={email}>{email || "Verification & operations"}</span>
        </p>
      </div>

      <div className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
        <nav aria-label="Admin sections">
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Operations</p>
          <ul className="space-y-1">
            {items.map((item, row) => {
              const on = item.id === active;
              const Icon = item.icon;
              return (
                <li key={item.id} className="vf-row" style={{ "--i": row } as React.CSSProperties}>
                  <button
                    type="button"
                    aria-current={on ? "page" : undefined}
                    onClick={() => {
                      onSelect(item.id);
                      setDrawer(false);
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-all duration-300",
                      on
                        ? "bg-linear-to-r from-robin-navy to-robin-blue font-semibold text-white shadow-[0_10px_24px_rgba(0,136,235,0.35)]"
                        : "font-medium text-robin-navy hover:translate-x-0.5 hover:bg-robin-blue/10",
                    )}
                  >
                    <Icon className={cn("size-[18px] shrink-0", !on && "text-robin-blue")} />
                    <span className="min-w-0 flex-1 leading-snug">{item.label}</span>
                    {!!item.badge && (
                      <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums", on ? "bg-white/25" : "bg-robin-blue/10 text-robin-blue")}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <div>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Midnight</p>
          <ul className="space-y-1">
            {LINKS.map((l, i) => {
              const on = pathname === l.href;
              return (
                <li key={l.href} className="vf-row" style={{ "--i": items.length + i } as React.CSSProperties}>
                  <Link
                    href={l.href}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-300",
                      on
                        ? "bg-linear-to-r from-robin-navy to-robin-blue font-semibold text-white shadow-[0_10px_24px_rgba(0,136,235,0.35)]"
                        : "font-medium text-robin-navy hover:translate-x-0.5 hover:bg-robin-blue/10",
                    )}
                  >
                    <l.icon className={cn("size-[18px] shrink-0", !on && "text-robin-blue")} />
                    <span className="truncate">{l.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1 border-t border-robin-navy/10 pt-3">
        <Link href="/" className="flex flex-1 items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-robin-navy/5">
          <ArrowLeft className="size-4" /> Site
        </Link>
        <button type="button" onClick={onSignOut} className="flex flex-1 items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-rose-50 hover:text-rose-600">
          <LogOut className="size-4" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[60] flex overflow-hidden bg-linear-to-br from-[#f5f9ff] via-[#eaf2fc] to-[#dce9fa] text-slate-900">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-sky-300/30 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-robin-blue/15 blur-3xl" />

      <aside className="relative hidden w-[17.5rem] shrink-0 p-4 pr-0 lg:block">
        <div className="h-full rounded-[2rem] border border-white/80 bg-white/80 p-4 shadow-[0_8px_30px_rgba(15,61,138,0.10)] backdrop-blur-md">
          {sidebar}
        </div>
      </aside>

      <div className="lg:hidden" inert={!drawer} aria-hidden={!drawer}>
        <div
          className={cn("fixed inset-0 z-40 bg-robin-navy/30 backdrop-blur-[2px] transition-opacity duration-300", drawer ? "opacity-100" : "pointer-events-none opacity-0")}
          onClick={() => setDrawer(false)}
        />
        <aside className={cn("fixed inset-y-0 left-0 z-50 w-[18rem] max-w-[86vw] p-3 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]", drawer ? "translate-x-0" : "-translate-x-full")}>
          <div className="relative h-full rounded-[2rem] border border-white/80 bg-white p-4 shadow-2xl">
            <button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className="absolute right-3 top-3 rounded-full p-2 text-robin-navy hover:bg-robin-navy/5">
              <X className="size-5" />
            </button>
            {sidebar}
          </div>
        </aside>
      </div>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 pb-2 pt-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" aria-label="Open menu" onClick={() => setDrawer(true)} className="flex size-10 items-center justify-center rounded-full border border-white/80 bg-white/85 text-robin-navy shadow-[0_8px_30px_rgba(15,61,138,0.08)] lg:hidden">
              <Menu className="size-5" />
            </button>
            <p className="hidden min-w-0 truncate text-sm text-slate-500 sm:block">
              Admin Panel<span className="mx-2 text-slate-300">/</span>
              <span className="font-semibold text-robin-navy">{current}</span>
            </p>
          </div>
          <button type="button" onClick={onRefresh} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-full border border-white/80 bg-white/85 px-4 text-sm font-semibold text-robin-navy shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white disabled:opacity-60">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-10 pt-3 sm:px-8">
          <div key={active ?? pathname} className="mx-auto w-full max-w-7xl space-y-5">{children}</div>
        </main>
      </div>
      {overlays}
    </div>
  );
}
