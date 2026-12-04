"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { useAutoScroll } from "./useAutoScroll";

/**
 * The "Experience the End of PDF Service Letters Era" pill.
 * A bright ray runs around its border (CSS only, see .glow-badge in globals.css).
 *
 * With `autoScroll`, clicking it starts a smooth automatic scroll down the whole page
 * (see useAutoScroll.ts). A small hint pill appears while it runs; any scroll, touch, click or key stops it.
 */
export default function GlowBadge({
  href,
  children,
  className,
  autoScroll = false,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  autoScroll?: boolean;
}) {
  const { running, start, stop } = useAutoScroll();

  return (
    <>
      <Link
        href={href}
        onClick={(e) => {
          if (!autoScroll) return;
          e.preventDefault();
          if (running) stop();
          else start();
        }}
        className={cn(
          "glow-badge group inline-block rounded-full border border-white/15 bg-white/5 p-[5px] backdrop-blur-sm sm:p-[6px]",
          "transition-transform duration-300 hover:scale-[1.03] active:scale-[0.99]",
          className,
        )}
      >
        <span className="block rounded-full bg-gradient-to-b from-[#1f4fd1] to-[#0f2f86] px-5 py-2.5 text-center text-[clamp(0.95rem,3.9vw,1.75rem)] font-medium leading-snug text-sky-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] sm:px-9 sm:py-3">
          {children}
        </span>
      </Link>

      {running &&
        createPortal(
          <div
            role="status"
            className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4"
          >
            <span className="flex items-center gap-2.5 rounded-full border border-white/15 bg-black/70 px-4 py-2 text-xs font-medium text-sky-50 shadow-lg backdrop-blur-md sm:text-sm">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-sky-400 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-sky-400" />
              </span>
              Auto-scrolling · scroll or tap to stop
            </span>
          </div>,
          document.body,
        )}
    </>
  );
}
