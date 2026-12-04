"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import "./TrustHero.css";

/**
 * The white "Verified Work History. Issued Once. Trusted Everywhere." panel
 * that sits right under the night-sky hero (Figma: Hero 2nd page).
 *
 * The motion is CSS (TrustHero.css). This component only tells the CSS when the
 * panel has scrolled into view, so the blur-in animation plays when people see it.
 */

const LINES = [
  { text: "Verified Work History.", className: "text-black" },
  { text: "Issued Once.", className: "text-[#0f3d8a]" },
  { text: "Trusted Everywhere.", className: "text-neutral-700" },
];

/**
 * Icons that travel along the ring (left -> right, fading in at one end of the
 * curve and out at the other). One full trip takes TRIP seconds; the icons are
 * spread evenly along the curve with a negative animation delay.
 */
const TRIP = 28;
const ORBIT = [
  { key: "private", src: "/icons/private-ico.svg", alt: "Privacy", size: "clamp(38px, 5cqw, 84px)", pop: 1.5 },
  { key: "pdf", src: "/icons/pdf-ico.svg", alt: "PDF", size: "clamp(38px, 5cqw, 84px)", pop: 1.65 },
  { key: "ai", src: "/icons/ai-ico.svg", alt: "AI", size: "clamp(44px, 6.2cqw, 100px)", pop: 1.8 },
  { key: "api", src: "/icons/api-ico.svg", alt: "API", size: "clamp(38px, 5cqw, 84px)", pop: 1.95 },
] as const;

export default function TrustHero() {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        // true while the panel is on screen, false once it has left:
        // the intro animation replays every time it comes back into view
        setVisible(entry.isIntersecting);
      },
      { threshold: [0, 0.2] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  let wordIndex = 0;

  return (
    <section
      ref={ref}
      data-visible={visible}
      className="th-ease relative z-20 -mt-[clamp(2rem,6vw,6rem)] overflow-hidden rounded-t-[clamp(3rem,11vw,10rem)] bg-white pt-[clamp(3.5rem,8vw,6.5rem)] pb-[clamp(4.5rem,8vw,7.5rem)] shadow-[0_-20px_60px_rgba(0,0,0,0.45)]"
    >
      {/* soft blue wash like the Figma background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-sky-50 to-transparent"
      />

      <div className="relative mx-auto flex max-w-6xl flex-col items-center px-4 text-center sm:px-6">
        {/* badge */}
        <div className="th-badge rounded-full border border-slate-200 bg-slate-50 px-[clamp(0.9rem,2vw,1.4rem)] py-[clamp(0.4rem,0.9vw,0.6rem)] shadow-sm">
          <span className="bg-gradient-to-r from-[#0088eb] to-[#0f3d8a] bg-clip-text text-[clamp(0.6rem,1.35vw,0.95rem)] font-medium uppercase tracking-wide text-transparent">
            Tamperproof Employment Credential Platform
          </span>
        </div>

        {/* headline - each word blurs in */}
        <h2 className="mt-[clamp(1.5rem,4vw,3rem)] text-[clamp(2.15rem,7.4vw,6.6rem)] font-bold leading-[1.02] tracking-[-0.04em]">
          {LINES.map((line) => (
            <span key={line.text} className={`block ${line.className}`}>
              {line.text.split(" ").map((word, i, arr) => {
                const idx = wordIndex++;
                return (
                  <span key={`${word}-${i}`}>
                    <span className="th-word" style={{ "--i": idx } as React.CSSProperties}>
                      {word}
                    </span>
                    {i < arr.length - 1 ? " " : ""}
                  </span>
                );
              })}
            </span>
          ))}
        </h2>

        {/* paragraph */}
        <p
          className="th-rise mt-[clamp(1.5rem,4vw,3.25rem)] max-w-[56rem] text-[clamp(1rem,2.5vw,2.15rem)] leading-snug text-neutral-600"
          style={{ "--delay": "1.15s" } as React.CSSProperties}
        >
          <strong className="font-bold text-neutral-700">Robin</strong> lets employers issue unforgeable service
          letters, gives verifiers{" "}
          <strong className="font-bold text-neutral-700">instant zero-knowledge proof</strong>, and puts
          professionals in charge of their own career credentials.
        </p>

        {/* button */}
        <div className="th-rise mt-[clamp(1.5rem,3.5vw,3rem)]" style={{ "--delay": "1.3s" } as React.CSSProperties}>
          <Link
            href="/register-company"
            className="th-cta inline-block rounded-full px-[clamp(1.6rem,3.4vw,2.4rem)] py-[clamp(0.7rem,1.5vw,1rem)] text-[clamp(1.05rem,2.3vw,1.75rem)] font-medium text-white"
          >
            Sign Up Today
          </Link>
        </div>
      </div>

      {/* orbit: ring + icons running along it + bird */}
      <div className="th-stage relative mt-[clamp(1.5rem,3vw,2.5rem)]">
        <div className="th-stage-in">
          <div aria-hidden className="th-ring" />

          {ORBIT.map((o, i) => (
            <div
              key={o.key}
              className="th-orbit"
              style={
                {
                  "--dur": `${TRIP}s`,
                  "--run-delay": `${-(i / ORBIT.length) * TRIP}s`,
                  "--base": `${50 - (i / ORBIT.length) * 100}deg`, // only used if animation is off
                } as React.CSSProperties
              }
            >
              <div className="th-icon" style={{ "--sz": o.size, "--pop": `${o.pop}s` } as React.CSSProperties}>
                <Image src={o.src} alt={o.alt} width={96} height={96} unoptimized draggable={false} />
              </div>
            </div>
          ))}

          {/* the Robin bird sits at the bottom of the ring */}
          <div className="th-orbit th-orbit--static">
            <div
              className="th-icon"
              style={{ "--sz": "clamp(84px, 13cqw, 210px)", "--pop": "1.3s" } as React.CSSProperties}
            >
              <Image
                src="/robin-bird.png"
                alt="Robin"
                width={345}
                height={343}
                priority
                draggable={false}
                className="th-bird"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
