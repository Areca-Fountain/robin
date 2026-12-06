"use client";

// App shell for the registrar portal: floating glass sidebar + slim top bar, the same layout as
// the company dashboard (components/dashboard/DashboardShell.tsx). It is a fixed full-screen
// layer, so the marketing Navbar and Footer cannot show through.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  ChevronDown,
  CreditCard,
  FilePlus2,
  FolderOpen,
  LogOut,
  Menu,
  Settings,
  X,
  type LucideIcon,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { cn } from "@/lib/utils";
import {
  FREE_LIMIT,
  type CompanyApplication,
  type RegistrarProfile,
  type SidebarSection,
} from "@/components/registrar/types";

interface NavItem {
  id: SidebarSection;
  label: string;
  icon: LucideIcon;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Companies",
    items: [
      { id: "manage-submissions", label: "Manage Submissions", icon: FolderOpen },
      { id: "add-submission", label: "Add New Submissions", icon: FilePlus2 },
    ],
  },
  {
    title: "Account",
    items: [
      { id: "profile-settings", label: "Profile Settings", icon: Settings },
      { id: "profile-verification", label: "Profile Verification", icon: BadgeCheck },
      { id: "manage-subscription", label: "Manage Subscription", icon: CreditCard },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export const SECTION_LABEL: Record<SidebarSection, string> = Object.fromEntries(
  ALL_ITEMS.map((i) => [i.id, i.label]),
) as Record<SidebarSection, string>;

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

interface ShellData {
  user: User;
  profile: RegistrarProfile;
  applications: CompanyApplication[];
}

function displayName({ user, profile }: ShellData) {
  return profile.full_name || (user.user_metadata?.full_name as string | undefined) || profile.username || "Registrar";
}

function buildAlerts({ profile, applications }: ShellData) {
  const out: { id: string; text: string; go: SidebarSection }[] = [];
  if (profile.verification_status === "Unverified" || profile.verification_status === "Rejected") {
    out.push({
      id: "kyc",
      text:
        profile.verification_status === "Rejected"
          ? "Your identity verification was rejected. Upload a clearer NIC / BR copy."
          : "Verify your identity with your NIC or BR to complete your registrar profile.",
      go: "profile-verification",
    });
  } else if (profile.verification_status === "Pending") {
    out.push({
      id: "kyc-wait",
      text: "Your identity verification is with Robin's team. We'll mark it Verified once it's approved.",
      go: "profile-verification",
    });
  }
  const underReview = applications.filter((a) => a.status === "Under Review").length;
  if (underReview > 0) {
    out.push({
      id: "review",
      text: `${underReview} ${underReview === 1 ? "submission is" : "submissions are"} under review. They can't be edited or deleted meanwhile.`,
      go: "manage-submissions",
    });
  }
  const rejected = applications.filter((a) => a.status === "Rejected").length;
  if (rejected > 0) {
    out.push({
      id: "rejected",
      text: `${rejected} ${rejected === 1 ? "submission was" : "submissions were"} rejected. Delete and resubmit with corrected documents.`,
      go: "manage-submissions",
    });
  }
  if (profile.subscription_plan === "Free" && applications.length >= FREE_LIMIT - 1) {
    out.push({
      id: "quota",
      text:
        applications.length >= FREE_LIMIT
          ? `You have used all ${FREE_LIMIT} free submissions. Upgrade to add more.`
          : `You have used ${applications.length} of ${FREE_LIMIT} free submissions.`,
      go: "manage-subscription",
    });
  }
  return out;
}

function BellMenu({ data, onSelect }: { data: ShellData; onSelect: (s: SidebarSection) => void }) {
  const { open, setOpen, ref } = usePopover();
  const alerts = buildAlerts(data);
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
            alerts.map((a, i) => (
              <button
                key={a.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onSelect(a.go);
                }}
                className="vf-row block w-full rounded-xl px-3 py-2.5 text-left hover:bg-robin-blue/10"
                style={{ "--i": i } as CSSProperties}
              >
                <span className="block text-sm text-slate-700">{a.text}</span>
                <span className="mt-0.5 block text-xs font-medium text-robin-blue">Open</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function AccountMenu({
  data,
  onSelect,
  signOut,
}: {
  data: ShellData;
  onSelect: (s: SidebarSection) => void;
  signOut: () => Promise<void>;
}) {
  const { open, setOpen, ref } = usePopover();
  const name = displayName(data);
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
          {name.trim().charAt(0).toUpperCase() || "R"}
        </span>
        <span className="hidden max-w-36 truncate text-sm font-semibold text-robin-navy sm:block">{name}</span>
        <ChevronDown className={cn("size-4 text-robin-navy transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div
          role="menu"
          className="animate-dropdown absolute right-0 top-full z-50 mt-3 w-72 max-w-[calc(100vw-2rem)] origin-top-right rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-robin-navy">{name}</p>
            <p className="truncate text-xs text-slate-500">
              {data.profile.username ? `@${data.profile.username} · ` : ""}
              {data.user.email}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Registrar · {data.profile.subscription_plan} plan
            </p>
          </div>
          <div className="my-1 h-px bg-slate-100" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onSelect("profile-settings");
            }}
            className="block w-full rounded-xl px-3 py-2 text-left text-sm text-slate-700 hover:bg-robin-blue/10"
          >
            Profile settings
          </button>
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

function NavBadge({ item, data, active }: { item: NavItem; data: ShellData; active: boolean }) {
  let text: string | null = null;
  if (item.id === "manage-submissions") text = String(data.applications.length);
  if (item.id === "profile-verification") text = data.profile.verification_status;
  if (item.id === "manage-subscription") text = data.profile.subscription_plan;
  if (!text) return null;
  const verified = item.id === "profile-verification" && text === "Verified";
  return (
    <span
      key={text}
      className={cn(
        "rgr-bump ml-auto shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
        active
          ? "bg-white/20 text-white"
          : verified
            ? "bg-emerald-100 text-emerald-700"
            : "bg-robin-blue/10 text-robin-blue",
      )}
    >
      {text}
    </span>
  );
}

function SidebarBody({
  data,
  active,
  onSelect,
  signOut,
}: {
  data: ShellData;
  active: SidebarSection;
  onSelect: (s: SidebarSection) => void;
  signOut: () => Promise<void>;
}) {
  const { profile, applications } = data;
  const free = profile.subscription_plan === "Free";
  const quotaPct = Math.min(100, (applications.length / FREE_LIMIT) * 100);
  const verified = profile.verification_status === "Verified";
  const name = displayName(data);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-center pt-0.5">
        <Link
          href="/"
          aria-label="Robin home"
          className="inline-block rounded-xl transition-transform duration-300 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-robin-blue"
        >
          <Image src="/robin-logo.png" alt="Robin – Leave with Impact" width={896} height={343} priority className="h-14 w-auto" />
        </Link>
      </div>

      <div className="mt-4 rounded-2xl bg-robin-navy/5 px-3 py-2.5">
        <p className="truncate text-sm font-semibold text-robin-navy" title={name}>
          {name}
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
          <span className={cn("size-1.5 rounded-full", verified ? "bg-emerald-500" : "bg-amber-500")} />
          {verified ? "Verified registrar" : "Not verified yet"}
          <span className="text-slate-300">·</span>
          <span>Registrar</span>
        </p>
      </div>

      <nav aria-label="Registrar" className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{group.title}</p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const row = ALL_ITEMS.indexOf(item);
                const isActive = active === item.id;
                const Icon = item.icon;
                return (
                  <li key={item.id} className="vf-row" style={{ "--i": row } as CSSProperties}>
                    <button
                      type="button"
                      onClick={() => onSelect(item.id)}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-all duration-300",
                        isActive
                          ? "rgr-nav-active bg-linear-to-r from-robin-navy to-robin-blue font-semibold text-white shadow-[0_10px_24px_rgba(0,136,235,0.35)]"
                          : "font-medium text-robin-navy hover:translate-x-0.5 hover:bg-robin-blue/10",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-[18px] shrink-0 transition-transform duration-300 group-hover:scale-110",
                          !isActive && "text-robin-blue",
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                      <NavBadge item={item} data={data} active={isActive} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-3 space-y-2 border-t border-robin-navy/10 pt-3">
        {free ? (
          <div className="rounded-2xl bg-linear-to-br from-robin-navy to-robin-blue p-3.5 text-white">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">Free plan</span>
              <span className="tabular-nums text-white/80">
                {applications.length} / {FREE_LIMIT} companies
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/25">
              <div
                key={applications.length}
                className="db-bar h-full rounded-full bg-white"
                style={{ width: `${quotaPct}%`, "--d": "600ms" } as CSSProperties}
              />
            </div>
            <button
              type="button"
              onClick={() => onSelect("manage-subscription")}
              className="mt-3 block w-full rounded-full bg-white px-3 py-1.5 text-center text-xs font-semibold text-robin-navy transition-transform hover:scale-[1.02]"
            >
              Upgrade to Premium
            </button>
          </div>
        ) : (
          <p className="rounded-2xl bg-robin-blue/10 px-3 py-2.5 text-xs font-semibold text-robin-navy">
            Premium plan · unlimited companies
          </p>
        )}
        <div className="flex items-center gap-1">
          <Link
            href="/"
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

/** Light-blue wash with two soft blobs, same as the company dashboard. */
export function RegistrarBackdrop({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[60] flex overflow-hidden bg-linear-to-br from-[#f5f9ff] via-[#eaf2fc] to-[#dce9fa] text-slate-900">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-sky-300/30 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-robin-blue/15 blur-3xl" />
      {children}
    </div>
  );
}

export default function RegistrarShell({
  user,
  profile,
  applications,
  active,
  onSelect,
  signOut,
  wide,
  children,
}: ShellData & {
  active: SidebarSection;
  onSelect: (s: SidebarSection) => void;
  signOut: () => Promise<void>;
  /** the submissions table gets more room than the forms */
  wide: boolean;
  children: ReactNode;
}) {
  const [drawer, setDrawer] = useState(false);
  const data: ShellData = { user, profile, applications };

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawer(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawer]);

  const pick = (s: SidebarSection) => {
    setDrawer(false);
    onSelect(s);
  };

  return (
    <RegistrarBackdrop>
      {/* desktop sidebar */}
      <aside className="relative hidden w-[17.5rem] shrink-0 p-4 pr-0 lg:block">
        <div className="h-full rounded-[2rem] border border-white/80 bg-white/80 p-4 shadow-[0_8px_30px_rgba(15,61,138,0.10)] backdrop-blur-md">
          <SidebarBody data={data} active={active} onSelect={pick} signOut={signOut} />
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
            <SidebarBody data={data} active={active} onSelect={pick} signOut={signOut} />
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
              Registrar Portal
              <span className="mx-2 text-slate-300">/</span>
              <span key={active} className="vf-fade inline-block font-semibold text-robin-navy">
                {SECTION_LABEL[active]}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <BellMenu data={data} onSelect={pick} />
            <AccountMenu data={data} onSelect={pick} signOut={signOut} />
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-10 pt-3 sm:px-8">
          <div key={active} className={cn("vf-fade mx-auto w-full", wide ? "max-w-6xl" : "max-w-4xl")}>
            {children}
          </div>
        </main>
      </div>
    </RegistrarBackdrop>
  );
}
