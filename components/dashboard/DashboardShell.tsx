"use client";

// App shell for the company dashboard: floating sidebar + slim top bar.
// The site Navbar hides itself on /dashboard (components/layout/Navbar.tsx), and this shell is
// a fixed full-screen layer, so nothing from the marketing layout can show through.

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  Bell,
  ChevronDown,
  CreditCard,
  FileText,
  KeyRound,
  LayoutDashboard,
  LayoutTemplate,
  Lock,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useCompany, type Me } from "@/components/dashboard/CompanyProvider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** hidden from team members */
  owner: boolean;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Letters",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, owner: false },
      { href: "/dashboard/issue", label: "Issue Service Letter", icon: FileText, owner: false },
      { href: "/dashboard/ai", label: "Generate with Robin AI", icon: Sparkles, owner: false },
      { href: "/dashboard/private", label: "Private Letters", icon: Lock, owner: false },
      { href: "/dashboard/formats", label: "Manage Formats", icon: LayoutTemplate, owner: false },
      { href: "/dashboard/revoke", label: "Revoke Letter", icon: Ban, owner: false },
    ],
  },
  {
    title: "Workspace",
    items: [
      { href: "/dashboard/team", label: "Assign Team", icon: Users, owner: true },
      { href: "/dashboard/api", label: "API Keys", icon: KeyRound, owner: true },
      { href: "/dashboard/verification", label: "Account Verification", icon: BadgeCheck, owner: false },
      { href: "/dashboard/subscription", label: "Subscription & Plan", icon: CreditCard, owner: true },
      { href: "/dashboard/settings", label: "Account Settings", icon: Settings, owner: true },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === "/dashboard" : pathname === href || pathname.startsWith(href + "/");
}

/** Closes on outside click and Escape. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

function buildAlerts(me: Me) {
  const out: { id: string; text: string; href: string | null }[] = [];
  const owner = me.role !== "team";
  if (!me.company.verified) {
    out.push({
      id: "verify",
      text: `Your company is ${me.company.status.toLowerCase()}. Letters show "Not verified" until Robin approves it.`,
      href: "/dashboard/verification",
    });
  }
  if (!me.company.walletAddress) {
    out.push({
      id: "wallet",
      text: "Connect your Cardano wallet so you can issue letters.",
      href: owner ? "/dashboard/settings" : null,
    });
  }
  const limit = me.company.freeLetterLimit || 5;
  if (me.company.subscriptionPlan === "Free" && me.stats.letters >= limit - 1) {
    out.push({
      id: "quota",
      text:
        me.stats.letters >= limit
          ? `You have used all ${limit} free letters.`
          : `You have used ${me.stats.letters} of ${limit} free letters.`,
      href: owner ? "/dashboard/subscription" : null,
    });
  }
  return out;
}

function BellMenu({ me }: { me: Me }) {
  const { open, setOpen, ref } = usePopover();
  const alerts = buildAlerts(me);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={alerts.length ? `Notifications (${alerts.length})` : "Notifications"}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative flex size-10 items-center justify-center rounded-full border border-white/80 bg-white/85 text-robin-navy shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white"
      >
        <Bell className="size-[18px]" />
        {alerts.length > 0 && (
          <span className="vf-halo absolute right-2 top-2 size-2.5 rounded-full border-2 border-white bg-robin-blue" />
        )}
      </button>
      {open && (
        <div
          role="menu"
          className="animate-dropdown absolute right-0 top-full z-50 mt-3 w-80 max-w-[calc(100vw-2rem)] origin-top-right rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
        >
          <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Alerts</p>
          {alerts.length === 0 ? (
            <p className="px-3 pb-3 text-sm text-slate-500">You&apos;re all caught up.</p>
          ) : (
            alerts.map((a) => {
              const body = <span className="block text-sm text-slate-700">{a.text}</span>;
              return a.href ? (
                <Link
                  key={a.id}
                  href={a.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-2.5 hover:bg-robin-blue/10"
                >
                  {body}
                  <span className="mt-0.5 block text-xs font-medium text-robin-blue">Open</span>
                </Link>
              ) : (
                <div key={a.id} className="rounded-xl px-3 py-2.5">
                  {body}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

function AccountMenu({ me, signOut }: { me: Me; signOut: () => Promise<void> }) {
  const { open, setOpen, ref } = usePopover();
  const owner = me.role !== "team";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 items-center gap-2.5 rounded-full border border-white/80 bg-white/85 py-1 pl-1 pr-3 shadow-[0_8px_30px_rgba(15,61,138,0.08)] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-linear-to-br from-robin-navy to-robin-blue text-sm font-bold text-white">
          {me.company.name.trim().charAt(0).toUpperCase() || "R"}
        </span>
        <span className="hidden max-w-36 truncate text-sm font-semibold text-robin-navy sm:block">
          {me.company.name}
        </span>
        <ChevronDown className={cn("size-4 text-robin-navy transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div
          role="menu"
          className="animate-dropdown absolute right-0 top-full z-50 mt-3 w-72 max-w-[calc(100vw-2rem)] origin-top-right rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-robin-navy">{me.company.name}</p>
            <p className="truncate text-xs text-slate-500">{me.email}</p>
            <p className="mt-1 text-xs capitalize text-slate-400">
              {me.role} · {me.company.subscriptionPlan} plan
            </p>
          </div>
          <div className="my-1 h-px bg-slate-100" />
          {owner && (
            <Link
              href="/dashboard/settings"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-robin-blue/10"
            >
              Account settings
            </Link>
          )}
          <Link
            href="/"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-robin-blue/10"
          >
            Back to Robin site
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => void signOut()}
            className="block w-full rounded-xl px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function SidebarBody({ me, pathname, signOut, onNavigate }: {
  me: Me;
  pathname: string;
  signOut: () => Promise<void>;
  onNavigate: () => void;
}) {
  const free = me.company.subscriptionPlan === "Free";
  const limit = me.company.freeLetterLimit || 5;
  const quotaPct = Math.min(100, (me.stats.letters / limit) * 100);
  const owner = me.role !== "team";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-center pt-0.5">
        <Link
          href="/"
          aria-label="Robin home"
          onClick={onNavigate}
          className="inline-block rounded-xl transition-transform duration-300 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-robin-blue"
        >
          <Image src="/robin-logo.png" alt="Robin – Leave with Impact" width={896} height={343} priority className="h-14 w-auto" />
        </Link>
      </div>

      <div className="mt-4 rounded-2xl bg-robin-navy/5 px-3 py-2.5">
        <p className="truncate text-sm font-semibold text-robin-navy" title={me.company.name}>
          {me.company.name}
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
          <span className={cn("size-1.5 rounded-full", me.company.verified ? "bg-emerald-500" : "bg-amber-500")} />
          {me.company.verified ? "Verified company" : "Not verified yet"}
          <span className="text-slate-300">·</span>
          <span className="capitalize">{me.role}</span>
        </p>
      </div>

      <nav aria-label="Dashboard" className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter((n) => !n.owner || owner);
          if (items.length === 0) return null;
          return (
            <div key={group.title}>
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {group.title}
              </p>
              <ul className="space-y-1">
                {items.map((item) => {
                  const row = ALL_ITEMS.indexOf(item);
                  const active = isActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <li key={item.href} className="vf-row" style={{ "--i": row } as React.CSSProperties}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-300",
                          active
                            ? "bg-linear-to-r from-robin-navy to-robin-blue font-semibold text-white shadow-[0_10px_24px_rgba(0,136,235,0.35)]"
                            : "font-medium text-robin-navy hover:translate-x-0.5 hover:bg-robin-blue/10",
                        )}
                      >
                        <Icon className={cn("size-[18px] shrink-0", !active && "text-robin-blue")} />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="mt-3 space-y-2 border-t border-robin-navy/10 pt-3">
        {free ? (
          <div className="rounded-2xl bg-linear-to-br from-robin-navy to-robin-blue p-3.5 text-white">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">Free plan</span>
              <span className="tabular-nums text-white/80">
                {me.stats.letters} / {limit} letters
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/25">
              <div className="db-bar h-full rounded-full bg-white" style={{ width: `${quotaPct}%`, "--d": "600ms" } as React.CSSProperties} />
            </div>
            {owner && (
              <Link
                href="/dashboard/subscription"
                onClick={onNavigate}
                className="mt-3 block rounded-full bg-white px-3 py-1.5 text-center text-xs font-semibold text-robin-navy transition-transform hover:scale-[1.02]"
              >
                Upgrade to Premium
              </Link>
            )}
          </div>
        ) : (
          <p className="rounded-2xl bg-robin-blue/10 px-3 py-2.5 text-xs font-semibold text-robin-navy">
            Premium plan · unlimited letters
          </p>
        )}
        <div className="flex items-center gap-1">
          <Link
            href="/"
            onClick={onNavigate}
            className="flex flex-1 items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-robin-navy/5"
          >
            <ArrowLeft className="size-4" /> Site
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex flex-1 items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

function Backdrop({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[60] flex overflow-hidden bg-linear-to-br from-[#f5f9ff] via-[#eaf2fc] to-[#dce9fa] text-slate-900">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-sky-300/30 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-robin-blue/15 blur-3xl" />
      {children}
    </div>
  );
}

export default function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { me, loading, error, signOut } = useCompany();
  const [drawer, setDrawer] = useState(false);

  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setDrawer(false);
  }

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawer(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawer]);

  if (loading) {
    return (
      <Backdrop>
        <div className="relative m-auto flex flex-col items-center gap-4" role="status">
          <Image src="/robin-bird.png" alt="" width={345} height={343} className="vp-breathe size-16" priority />
          <p className="text-sm font-medium text-robin-navy">Loading your company…</p>
        </div>
      </Backdrop>
    );
  }

  if (!me) {
    return (
      <Backdrop>
        <div className="relative m-auto max-w-md space-y-4 p-6 text-center">
          <p className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {error || "Could not load your company."}
          </p>
          <Button variant="outline" onClick={() => void signOut()}>
            Sign out and try another account
          </Button>
        </div>
      </Backdrop>
    );
  }

  const current = [...ALL_ITEMS]
    .filter((i) => isActive(pathname, i.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const wide = pathname === "/dashboard";

  return (
    <Backdrop>
      {/* desktop sidebar */}
      <aside className="relative hidden w-[17.5rem] shrink-0 p-4 pr-0 lg:block">
        <div className="h-full rounded-[2rem] border border-white/80 bg-white/80 p-4 shadow-[0_8px_30px_rgba(15,61,138,0.10)] backdrop-blur-md">
          <SidebarBody me={me} pathname={pathname} signOut={signOut} onNavigate={() => {}} />
        </div>
      </aside>

      {/* mobile drawer */}
      <div className="lg:hidden" inert={!drawer} aria-hidden={!drawer}>
        <div
          className={cn(
            "fixed inset-0 z-40 bg-robin-navy/30 backdrop-blur-[2px] transition-opacity duration-300",
            drawer ? "opacity-100" : "pointer-events-none opacity-0",
          )}
          onClick={() => setDrawer(false)}
        />
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 w-[18rem] max-w-[86vw] p-3 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
            drawer ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="relative h-full rounded-[2rem] border border-white/80 bg-white p-4 shadow-2xl">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setDrawer(false)}
              className="absolute right-3 top-3 rounded-full p-2 text-robin-navy hover:bg-robin-navy/5"
            >
              <X className="size-5" />
            </button>
            <SidebarBody me={me} pathname={pathname} signOut={signOut} onNavigate={() => setDrawer(false)} />
          </div>
        </aside>
      </div>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 pb-2 pt-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setDrawer(true)}
              className="flex size-10 items-center justify-center rounded-full border border-white/80 bg-white/85 text-robin-navy shadow-[0_8px_30px_rgba(15,61,138,0.08)] lg:hidden"
            >
              <Menu className="size-5" />
            </button>
            <p className="hidden min-w-0 truncate text-sm text-slate-500 sm:block">
              Company Dashboard
              {current && (
                <>
                  <span className="mx-2 text-slate-300">/</span>
                  <span className="font-semibold text-robin-navy">{current.label}</span>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <BellMenu me={me} />
            <AccountMenu me={me} signOut={signOut} />
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-10 pt-3 sm:px-8">
          <div key={pathname} className={cn("mx-auto w-full", wide ? "max-w-7xl" : "max-w-4xl vf-fade")}>
            {children}
          </div>
        </main>
      </div>
    </Backdrop>
  );
}
