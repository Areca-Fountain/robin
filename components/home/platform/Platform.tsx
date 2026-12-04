"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  History,
  Lock,
  Plug,
  Settings,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import Folder, { type FolderEntry } from "@/components/ui/Folder";

/**
 * "Everything a service letter needs to be trusted." - fifth panel of the home
 * page, under Solutions.
 *
 *   top row : intro copy (left) + the interactive Folder of service letters (right)
 *   below   : six feature cards in a 3 x 2 grid
 *
 * Entrance + hover + icon motion is CSS (`plat-*` block in app/globals.css,
 * plus the shared .hiw-* helpers). The folder animates itself (components/ui/Folder).
 */

interface Feature {
  icon: LucideIcon;
  title: string;
  text: string;
}

const FEATURES: Feature[] = [
  {
    icon: Lock,
    title: "Tamper-evident letters",
    text: "Every PDF fingerprint is locked on Cardano with SHA-256, so any change is detectable and every copy is verifiable.",
  },
  {
    icon: Plug,
    title: "Bulk, AI and API issuance",
    text: "Draft with Robin AI, upload an Excel sheet or call the REST API. Every stage of company maturity is covered.",
  },
  {
    icon: UsersRound,
    title: "Consent management",
    text: "Employees approve each verifier and share only the claims needed. NIC, salary and exact dates stay private.",
  },
  {
    icon: History,
    title: "Permanent audit trail",
    text: "Issuance and revocation are recorded on-chain, giving a public, checkable history of every letter.",
  },
  {
    icon: BadgeCheck,
    title: "Verified company status",
    text: "Registrar KYC and BR checks mean verifiers see a verified company badge before they trust a letter.",
  },
  {
    icon: Settings,
    title: "Team & registrar admin",
    text: "Team accounts, custom letter formats, registrars managing many companies and billing in one dashboard.",
  },
];

// Fixed line breaks keep the heading tidy.
const TITLE_LINES = ["Everything a service letter", "needs to be trusted."];

// The papers that live inside the folder.
const FOLDER_ITEMS: FolderEntry[] = [
  { title: "Service letter", description: "Locked on Cardano" },
  { title: "Tenure proof", description: "Zero-knowledge, via Midnight" },
  { title: "Role verified", description: "Consent-backed claim" },
];

/** Folder scale per viewport, so the opened papers never spill off a phone screen. */
function useFolderSize() {
  const [size, setSize] = useState<number | null>(null);
  useEffect(() => {
    const pick = () => {
      const w = window.innerWidth;
      setSize(w < 480 ? 0.85 : w < 640 ? 1 : w < 1024 ? 1.15 : 1.3);
    };
    pick();
    window.addEventListener("resize", pick);
    return () => window.removeEventListener("resize", pick);
  }, []);
  return size;
}

export default function Platform() {
  let w = 0;
  const folderSize = useFolderSize();

  return (
    <section
      id="platform"
      className="relative z-20 scroll-mt-24 bg-slate-50 pb-[clamp(6rem,10vw,9rem)] pt-[clamp(4rem,8vw,7rem)]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* intro + folder */}
        <div className="flex flex-col items-center gap-6 text-center">
          <Reveal className="mx-auto flex max-w-2xl flex-col items-center">
            <div className="sol-eyebrow text-xs font-semibold uppercase tracking-[0.22em] text-blue-600">Platform</div>
            <h2 className="mt-4 text-[clamp(2rem,4.4vw,3.4rem)] font-bold leading-[1.08] tracking-[-0.035em] text-slate-900">
              <span className="sr-only">{TITLE_LINES.join(" ")}</span>
              <span aria-hidden>
                {TITLE_LINES.map((line, li) => (
                  <span key={li} className="block">
                    {line.split(" ").map((word, i, arr) => (
                      <span key={i} className="hiw-word" style={{ "--w": w++ } as CSSProperties}>
                        {word}
                        {i < arr.length - 1 ? "\u00A0" : ""}
                      </span>
                    ))}
                  </span>
                ))}
              </span>
            </h2>
            <p className="hiw-sub mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-[1.05rem]">
              Issuance, custody, consent, verification and revocation in one flow, with the controls HR and
              compliance teams expect.
            </p>
            <Link
              href="#platform-features"
              className="hiw-sub plat-btn mt-8 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 shadow-2xs"
            >
              Platform overview
              <ArrowRight className="sol-arrow size-4" strokeWidth={2.25} aria-hidden />
            </Link>
          </Reveal>

          {/* interactive folder */}
          <div className="plat-stage relative mx-auto flex min-h-[21rem] w-full max-w-xl flex-col items-center justify-center pb-4 pt-16 sm:min-h-[26rem] sm:pt-20">
            <span aria-hidden className="plat-glow" />
            <span aria-hidden className="plat-glow plat-glow-b" />
            {folderSize !== null && (
              <Folder
                label="My records"
                items={FOLDER_ITEMS}
                mode="flap"
                variant="solid"
                layout="spread"
                color="#2563eb"
                paperColor="#ffffff"
                tabPosition="right"
                openOn="click"
                size={folderSize}
                frost={0.25}
                tilt={0.5}
                speed={1}
                bounce={0.4}
                peek
                intro
                draggable
                zoomOnClick
                theme="light"
              />
            )}
            <p className="plat-hint mt-8 flex items-center gap-2 text-xs font-medium text-slate-500">
              <span aria-hidden className="plat-dot" />
              Click to open · drag a letter out
            </p>
          </div>
        </div>

        {/* feature grid */}
        <ul id="platform-features" className="mt-[clamp(3rem,6vw,5rem)] scroll-mt-28 grid list-none grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <li key={f.title} className="h-full">
                <Reveal delay={(i % 3) * 110 + Math.floor(i / 3) * 130} className="hiw-pop h-full">
                  <div className="plat-card group flex h-full flex-col rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-7">
                    <span
                      className="plat-icon relative grid size-11 place-items-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600"
                      style={{ "--s": i } as CSSProperties}
                    >
                      <Icon className="size-[1.15rem]" strokeWidth={1.75} aria-hidden />
                    </span>
                    <h3 className="mt-6 text-[1.05rem] font-semibold tracking-tight text-slate-900">{f.title}</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-500">{f.text}</p>
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
