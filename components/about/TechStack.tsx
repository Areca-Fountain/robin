"use client";

import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { useInView } from "./useInView";

/**
 * Technologies used to build Robin, shown as logo chips.
 *
 * To add one: push an entry to TECH.
 *  - logo files in /public (svg/png): { name: "Name", src: "/logos/name.svg" }
 *  - or an inline svg:                 { name: "Name", icon: <svg .../> }
 */

interface Tech {
  name: string;
  src?: string;
  icon?: ReactNode;
}

const svgProps = { viewBox: "0 0 24 24", className: "size-full", "aria-hidden": true } as const;

const TECH: Tech[] = [
  {
    name: "Next.js",
    icon: (
      <svg {...svgProps}>
        <circle cx="12" cy="12" r="12" fill="#0a0a0a" />
        <path d="M8.6 16.6V7.4l7 9.2M15.4 7.4v5" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: "React",
    icon: (
      <svg viewBox="-11.5 -10.2 23 20.4" className="size-full" aria-hidden>
        <circle r="2.05" fill="#61dafb" />
        <g fill="none" stroke="#61dafb" strokeWidth="1">
          <ellipse rx="11" ry="4.2" />
          <ellipse rx="11" ry="4.2" transform="rotate(60)" />
          <ellipse rx="11" ry="4.2" transform="rotate(120)" />
        </g>
      </svg>
    ),
  },
  {
    name: "TypeScript",
    icon: (
      <svg {...svgProps}>
        <rect width="24" height="24" rx="4" fill="#3178c6" />
        <text x="12.5" y="19" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#fff" fontFamily="Arial, Helvetica, sans-serif">
          TS
        </text>
      </svg>
    ),
  },
  {
    name: "Tailwind CSS",
    icon: (
      <svg {...svgProps}>
        <path
          fill="#38bdf8"
          d="M12 4.8c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.9.2 1.6.9 2.3 1.6C13.7 10.6 15 12 18 12c3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.9-.2-1.6-.9-2.3-1.6C16.3 6.2 15 4.8 12 4.8zM6 12c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.9.2 1.6.9 2.3 1.6 1.2 1.2 2.5 2.6 5.5 2.6 3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.9-.2-1.6-.9-2.3-1.6C10.3 13.4 9 12 6 12z"
        />
      </svg>
    ),
  },
  {
    name: "Supabase",
    icon: (
      <svg {...svgProps}>
        <path fill="#3ecf8e" d="M13.6 2 4 13.8h7L10.4 22 20 10.2h-7z" />
      </svg>
    ),
  },
  { name: "Cardano", src: "/logos/cardano-color.svg" },
  { name: "Midnight", src: "/logos/midnight-color.svg" },
  { name: "Lace", src: "/logos/lace.svg" },
];

export default function TechStack({ compact = false }: { compact?: boolean }) {
  const { ref, inView } = useInView<HTMLDivElement>(0.2);

  return (
    <div ref={ref} data-in={inView} className={`tech-stack mx-auto max-w-4xl ${compact ? "mt-12" : "mt-20"}`}>
      <p className="tech-title text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Built with</p>

      <ul className="mt-6 flex list-none flex-wrap items-center justify-center gap-3 sm:gap-4">
        {TECH.map((t, i) => (
          <li key={t.name} className="tech-chip-wrap" style={{ "--i": i } as CSSProperties}>
            <div className="tech-chip group flex items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 shadow-[0_6px_18px_-10px_rgba(15,23,42,0.35)]">
              <span className="tech-logo block size-6 shrink-0 sm:size-7">
                {t.src ? (
                  <Image src={t.src} alt="" width={28} height={28} unoptimized className="size-full object-contain" />
                ) : (
                  t.icon
                )}
              </span>
              <span className="text-sm font-semibold tracking-tight text-slate-700 sm:text-base">{t.name}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
