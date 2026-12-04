"use client";

import { useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import ProfileCard from "./ProfileCard";

/**
 * "Meet Team Godfather" - About us section (React Bits ProfileCard).
 *
 * 1. Edit TEAM below to change the cards (name, title, handle, githubUrl, avatarUrl).
 * 2. First the team shows as an avatar stack; hovering one shows a tooltip with the member's
 *    name and GitHub username under it.
 * 3. "Click to View Team" expands the profile cards (20% smaller than the original size).
 *    They mount on first open, so ProfileCard's light/tilt intro plays as they appear.
 * 4. Hover tilt, holo light and photo parallax come from ProfileCard itself.
 *
 * Used on the home page (under Platform) and on /about.
 */

const TEAM_NAME = "Godfather";

interface Member {
  name: string;
  title: string;
  handle: string;
  githubUrl?: string; // leave out to hide the Contact button
  avatarUrl: string;
}

const TEAM: Member[] = [
  {
    name: "Nethsara Gunathilaka",
    title: "Uva Wellassa University of Sri Lanka",
    handle: "nethsarag",
    githubUrl: "https://github.com/nethsarag",
    avatarUrl: "/images/team/nethsara.png",
  },
  // TODO: replace the placeholder names / universities with the real details.
  {
    name: "Indunil Kavishka",
    title: "Uva Wellassa University of Sri Lanka",
    handle: "indunil-kavishka",
    githubUrl: "https://github.com/indunil-kavishka",
    avatarUrl: "/images/team/indunil.png",
  },
  {
    name: "Thaksala Madhuwantha",
    title: "Uva Wellassa University of Sri Lanka",
    handle: "ThaksalaMadhuwantha",
    githubUrl: "https://github.com/ThaksalaMadhuwantha",
    avatarUrl: "/images/team/thaksala.png",
  },
];

/** Avatar stack with a tooltip (name + GitHub username) that follows the cursor a little. */
function AvatarStack() {
  const [hover, setHover] = useState<number | null>(null);
  const [dx, setDx] = useState(0);

  const onMove = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setDx(((e.clientX - r.left - r.width / 2) / r.width) * 44);
  };

  return (
    <ul className="mx-auto flex list-none items-center justify-center pt-24 pl-3">
      {TEAM.map((m, i) => {
        const active = hover === i;
        return (
          <li
            key={m.handle}
            className="relative -ml-3"
            style={{ zIndex: active ? 50 : TEAM.length - i }}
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
            <a
              href={m.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${m.name} on GitHub`}
              className="about-avatar block size-[clamp(3.6rem,7vw,5.5rem)] overflow-hidden rounded-full border-[3px] border-white bg-slate-200 shadow-[0_0_0_1px_rgba(15,61,138,0.18),0_8px_20px_-8px_rgba(15,23,42,0.5)]"
              style={{ transform: active ? "translateY(-6px) scale(1.12)" : "none" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.avatarUrl} alt={m.name} draggable={false} className="size-full object-cover object-top" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** Rises + fades in right after it mounts (the cards mount when the team is first opened). */
function RiseIn({ index, children }: { index: number; children: React.ReactNode }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div
      data-visible={shown}
      style={{ transitionDelay: `${index * 150}ms` }}
      className="about-rise w-[clamp(192px,21.5vw,336px)] shrink-0 snap-center"
    >
      <div className="about-float" style={{ "--float-delay": `${-index * 1.7}s` } as CSSProperties}>
        {children}
      </div>
    </div>
  );
}

export default function AboutTeam({ standalone = false }: { standalone?: boolean }) {
  const [open, setOpen] = useState(false);
  const [everOpened, setEverOpened] = useState(false);

  const toggle = () => {
    setOpen((o) => !o);
    setEverOpened(true);
  };

  return (
    <section
      id="about"
      className={
        standalone
          ? "relative z-20 flex-1 bg-white pb-[clamp(4rem,8vw,7rem)] pt-[clamp(6rem,10vw,9rem)]"
          : "relative z-20 -mt-10 overflow-hidden rounded-t-[2.5rem] bg-white pb-[clamp(4rem,8vw,7rem)] pt-[clamp(4rem,8vw,7rem)] shadow-[0_-20px_60px_rgba(0,0,0,0.45)] sm:-mt-14 sm:rounded-t-[3rem]"
      }
    >
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6">
        <span className="inline-block rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-medium uppercase tracking-wide text-robin-navy">
          About us
        </span>
        <h2 className="mt-5 text-[clamp(2.15rem,6vw,5rem)] font-bold leading-[1.05] tracking-[-0.04em] text-black">
          Meet Team <span className="text-robin-navy">{TEAM_NAME}</span>
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-[clamp(1rem,1.6vw,1.35rem)] font-light leading-snug tracking-tight text-slate-500">
          The students behind Robin, building tamper-proof service letters on Cardano and Midnight.
        </p>

        <AvatarStack />

        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls="about-team-cards"
          className="about-btn group relative mt-10 inline-flex items-center gap-3 overflow-hidden rounded-full bg-robin-navy px-7 py-3.5 text-sm font-semibold text-white shadow-[0_10px_30px_-10px_rgba(15,61,138,0.8)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-10px_rgba(0,136,235,0.9)] active:translate-y-0 active:scale-95 sm:text-base"
        >
          <span className="relative z-10">{open ? "Hide Team" : "Click to View Team"}</span>
          <svg
            className={`relative z-10 size-4 transition-transform duration-500 ${open ? "rotate-180" : ""}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {/* expands to the profile cards (one row, 20% smaller than before) */}
        <div id="about-team-cards" className="about-expand" data-open={open}>
          <div className="min-h-0 overflow-hidden">
            <div className="about-row flex flex-nowrap items-start gap-[clamp(16px,3.1vw,51px)] overflow-x-auto px-2 pb-10 pt-12 snap-x snap-mandatory md:justify-center">
              {everOpened &&
                TEAM.map((m, i) => (
                  <RiseIn key={m.handle} index={i}>
                    <ProfileCard
                      className="about-card"
                      theme="light"
                      name={m.name}
                      title={m.title}
                      handle={m.handle}
                      status="Online"
                      avatarUrl={m.avatarUrl}
                      contactText={m.githubUrl ? "GitHub" : ""}
                      onContactClick={() => m.githubUrl && window.open(m.githubUrl, "_blank", "noopener,noreferrer")}
                    />
                  </RiseIn>
                ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
