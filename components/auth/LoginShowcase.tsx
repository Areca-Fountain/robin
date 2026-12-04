// Brand panel beside the company login form. Purely presentational: the motion lives in
// `.cl-*` in ./login.css.

import Image from "next/image";
import { Check } from "lucide-react";
import "./login.css";

const LINES = ["92%", "100%", "84%", "96%", "61%"];

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as React.CSSProperties;

export default function LoginShowcase({
  title = "Service letters anyone can verify",
  text = "Sign in to issue, manage and revoke your company's letters from one dashboard.",
}: {
  title?: string;
  text?: string;
}) {
  return (
    <aside className="cl-panel flex flex-col justify-between gap-8 p-6 text-white sm:p-8 lg:p-10">
      <div className="anim-rise" style={delay(150)}>
        <h2 className="max-w-sm text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
          {title}
        </h2>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-sky-100/80">
          {text}
        </p>
      </div>

      {/* A letter being checked and sealed. Decorative, so hidden from screen readers and small screens. */}
      <div aria-hidden className="relative mx-auto hidden w-full max-w-[17rem] lg:block">
        <div className="cl-float relative">
          <div className="cl-sheet">
            <div className="flex items-center gap-2.5">
              <span className="size-8 rounded-lg bg-linear-to-br from-robin-navy to-robin-blue" />
              <span className="flex-1 space-y-1.5">
                <span className="cl-line h-2 !bg-robin-navy/70" style={{ width: "55%", "--i": 0 } as React.CSSProperties} />
                <span className="cl-line h-1.5" style={{ width: "35%", "--i": 1 } as React.CSSProperties} />
              </span>
            </div>
            <div className="mt-6 space-y-2.5">
              {LINES.map((width, i) => (
                <span key={i} className="cl-line h-1.5" style={{ width, "--i": i + 2 } as React.CSSProperties} />
              ))}
            </div>
            <div className="mt-8 flex items-end justify-between">
              <span className="w-24 space-y-1.5">
                <svg viewBox="0 0 96 28" className="h-7 w-24" fill="none">
                  <path
                    className="cl-sign"
                    pathLength="1"
                    d="M3 20c8-14 14-17 15-10s-6 15 2 11 10-13 15-11-3 12 4 11 9-9 14-8 1 8 9 6 14-9 31-8"
                    stroke="#0f3d8a"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="cl-line h-px bg-robin-navy/30" style={{ width: "100%", "--i": 8 } as React.CSSProperties} />
              </span>
              <span className="cl-seal">
                <Check className="size-6" strokeWidth={3} />
                <span className="text-[10px] font-bold">Verified</span>
              </span>
            </div>
            <span className="cl-scan" />
          </div>
          <Image src="/robin-bird.png" alt="" width={345} height={343} className="cl-bird" />
        </div>
      </div>

      <p className="anim-rise hidden text-sm text-sky-100/70 lg:block" style={delay(450)}>
        Robin. Leave with impact.
      </p>
    </aside>
  );
}
