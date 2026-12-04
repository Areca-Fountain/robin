"use client";

import { useState, type CSSProperties, type MouseEvent } from "react";
import TechStack from "./TechStack";
import { useInView } from "./useInView";
import "./AboutTeam.css";

/**
 * "Meet Team Godfather" - About us section.
 *
 * 1. Edit TEAM below to change the circles (name, handle, githubUrl, avatarUrl).
 * 2. The avatar circles pop in one by one when the section scrolls into view, then keep a soft
 *    floating motion with a glowing halo behind them. Hovering one lifts it and shows a tooltip
 *    with the member's name and GitHub username.
 * 3. Under the circles, <TechStack /> shows the logos of the technologies used (edit TECH in TechStack.tsx).
 *
 * Used on the home page (under Platform) and on /about.
 */

const TEAM_NAME = "Godfather";

interface Member {
  name: string;
  handle: string;
  githubUrl?: string;
  avatarUrl: string;
}

const TEAM: Member[] = [
  {
    name: "Nethsara Gunathilaka",
    handle: "nethsarag",
    githubUrl: "https://github.com/nethsarag",
    avatarUrl: "/images/team/nethsara.png",
  },
  {
    name: "Indunil Kavishka",
    handle: "indunil-kavishka",
    githubUrl: "https://github.com/indunil-kavishka",
    avatarUrl: "/images/team/indunil.png",
  },
  {
    name: "Thaksala Madhuwantha",
    handle: "ThaksalaMadhuwantha",
    githubUrl: "https://github.com/ThaksalaMadhuwantha",
    avatarUrl: "/images/team/thaksala.png",
  },
];

/** Avatar circles with halo + float animation and a tooltip that follows the cursor a little. */
function AvatarStack({ compact = false }: { compact?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const [dx, setDx] = useState(0);
  const { ref, inView } = useInView<HTMLDivElement>(0.3);

  const onMove = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setDx(((e.clientX - r.left - r.width / 2) / r.width) * 44);
  };

  return (
    <div ref={ref} data-in={inView} className={`about-stack relative mx-auto w-fit px-6 ${compact ? "mt-20" : "mt-24"}`}>
      {/* soft glowing halo + expanding rings behind the circles */}
      <span aria-hidden className="about-halo pointer-events-none absolute left-1/2 top-1/2 -z-10" />
      <span aria-hidden className="about-ring pointer-events-none absolute left-1/2 top-1/2 -z-10" />
      <span
        aria-hidden
        style={{ animationDelay: "1.6s" }}
        className="about-ring pointer-events-none absolute left-1/2 top-1/2 -z-10"
      />

      <ul className="flex list-none items-center justify-center pl-3">
        {TEAM.map((m, i) => {
          const active = hover === i;
          return (
            <li
              key={m.handle}
              className="about-pop relative -ml-3"
              style={{ zIndex: active ? 50 : TEAM.length - i, "--i": i } as CSSProperties}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onMouseMove={onMove}
            >
              {active && (
                <div
                  key={m.handle}
                  className="about-tip pointer-events-none absolute -top-[4.6rem] left-1/2 z-50 whitespace-nowrap rounded-xl bg-black px-4 py-2 text-center shadow-xl"
                  style={{ "--tip-x": `${dx}px`, "--tip-r": `${dx / 4}deg` } as CSSProperties}
                >
                  <span className="pointer-events-none absolute inset-x-6 -bottom-px h-px bg-gradient-to-r from-transparent via-sky-400 to-transparent" />
                  <span className="pointer-events-none absolute -bottom-px left-1/4 h-px w-2/5 bg-gradient-to-r from-transparent via-blue-500 to-transparent" />
                  <div className="text-sm font-bold leading-tight text-white">{m.name}</div>
                  <div className="mt-0.5 text-xs leading-tight text-slate-300">@{m.handle}</div>
                </div>
              )}
              <div className="about-bob" style={{ "--i": i } as CSSProperties}>
                <a
                  href={m.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${m.name} on GitHub`}
                  className="about-avatar block size-[clamp(4.5rem,9vw,7rem)] overflow-hidden rounded-full border-[3px] border-white bg-slate-200 shadow-[0_0_0_1px_rgba(15,61,138,0.18),0_10px_26px_-8px_rgba(15,23,42,0.55)]"
                  style={{ transform: active ? "translateY(-6px) scale(1.12)" : "none" }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.avatarUrl} alt={m.name} draggable={false} className="size-full object-cover object-top" />
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function AboutTeam({ standalone = false }: { standalone?: boolean }) {
  return (
    <section
      id="about"
      className={
        standalone
          ? "relative z-20 flex flex-1 flex-col justify-center bg-white pb-[clamp(2rem,5vh,4rem)] pt-[clamp(1.5rem,4vh,3rem)]"
          : "relative z-20 overflow-hidden bg-white pb-[clamp(4rem,8vw,7rem)] pt-[clamp(4rem,8vw,7rem)]"
      }
    >
      <div className="mx-auto w-full max-w-7xl px-4 text-center sm:px-6">
        <span className="inline-block rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-medium uppercase tracking-wide text-robin-navy">
          About us
        </span>
        <h2
          className={`mt-5 font-bold ${standalone ? "text-[clamp(2.15rem,min(6vw,8.5vh),4.25rem)]" : "text-[clamp(2.15rem,6vw,5rem)]"} leading-[1.05] tracking-[-0.04em] text-black`}
        >
          Meet Team <span className="text-robin-navy">{TEAM_NAME}</span>
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-[clamp(1rem,1.6vw,1.35rem)] font-light leading-snug tracking-tight text-slate-500">
          The students behind Robin, building tamper-proof service letters on Cardano and Midnight.
        </p>

        <AvatarStack compact={standalone} />

        <TechStack compact={standalone} />
      </div>
    </section>
  );
}
