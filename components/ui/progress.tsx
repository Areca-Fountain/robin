"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Radial progress ring (same API as the animate-ui / shadcn ProgressRadial).
 *
 *   <ProgressRadial value={42} size={80} startAngle={-90} endAngle={180}
 *                   strokeWidth={5} indicatorClassName="text-green-500">
 *     ...centre content...
 *   </ProgressRadial>
 *
 * Extra props for Robin branding:
 *   gradient   - [from, to] colours for the arc. When set it replaces the
 *                `currentColor` stroke of `indicatorClassName`.
 *   glow       - soft blue glow around the arc.
 */

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

export interface ProgressRadialProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 0 - 100 */
  value: number;
  size?: number;
  strokeWidth?: number;
  /** Degrees. 0 = 3 o'clock, -90 = 12 o'clock. Arc runs clockwise. */
  startAngle?: number;
  endAngle?: number;
  indicatorClassName?: string;
  trackClassName?: string;
  gradient?: readonly [string, string];
  glow?: boolean;
}

export function ProgressRadial({
  value,
  size = 80,
  strokeWidth = 6,
  startAngle = -90,
  endAngle = 270,
  className,
  indicatorClassName,
  trackClassName,
  gradient,
  glow = false,
  children,
  ...props
}: ProgressRadialProps) {
  const gradientId = React.useId();
  const clamped = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));

  const r = (size - strokeWidth) / 2;
  const c = size / 2;
  // A full 360 degree arc cannot be drawn with a single SVG arc command
  const sweep = Math.min(359.99, Math.max(1, endAngle - startAngle));
  const [x0, y0] = polar(c, c, r, startAngle);
  const [x1, y1] = polar(c, c, r, startAngle + sweep);
  const d = `M ${x0} ${y0} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${x1} ${y1}`;

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
      {...props}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 overflow-visible">
        {gradient && (
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradient[0]} />
              <stop offset="100%" stopColor={gradient[1]} />
            </linearGradient>
          </defs>
        )}
        <path
          d={d}
          pathLength={100}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className={cn("text-slate-200", trackClassName)}
        />
        <path
          d={d}
          pathLength={100}
          fill="none"
          stroke={gradient ? `url(#${gradientId})` : "currentColor"}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${clamped} 100`}
          opacity={clamped <= 0 ? 0 : 1}
          className={indicatorClassName}
          style={{
            transition: "stroke-dasharray 180ms linear",
            filter: glow ? "drop-shadow(0 0 5px rgba(0,136,235,0.55))" : undefined,
          }}
        />
      </svg>
      <div className="relative z-10 flex items-center justify-center">{children}</div>
    </div>
  );
}
