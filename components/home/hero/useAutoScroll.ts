"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Automatic, cinematic scroll down the page.
 *
 * - Eases in (RAMP_UP seconds), cruises at SPEED px/s, eases out over the last SLOW_ZONE px.
 * - Stops by itself at the bottom, and the moment the visitor scrolls, touches, clicks or presses a key.
 * - Does nothing for visitors who prefer reduced motion.
 */

const SPEED = 240; // cruising speed, pixels per second (lower = slower)
const RAMP_UP = 1.4; // seconds to reach full speed
const SLOW_ZONE = 700; // px from the bottom where it starts slowing down

const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

const STOP_EVENTS = ["wheel", "touchstart", "touchmove", "keydown", "mousedown"] as const;

export function useAutoScroll() {
  const [running, setRunning] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => stopRef.current?.(), []);

  const start = useCallback(() => {
    if (stopRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const root = document.documentElement;
    const prevBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto"; // the page uses smooth scrolling in CSS, which would fight every frame

    let raf = 0;
    let last = 0;
    let t0 = 0;
    let pos = window.scrollY;
    let expected = pos;

    const finish = () => {
      cancelAnimationFrame(raf);
      STOP_EVENTS.forEach((e) => window.removeEventListener(e, finish));
      root.style.scrollBehavior = prevBehavior;
      stopRef.current = null;
      setRunning(false);
    };

    const tick = (now: number) => {
      if (!t0) {
        t0 = now;
        last = now;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // the page was moved by something other than us (scrollbar drag, etc.)
      if (Math.abs(window.scrollY - expected) > 4) return finish();

      const max = root.scrollHeight - window.innerHeight;
      const remaining = max - pos;
      if (remaining <= 0.5) return finish();

      const up = smooth((now - t0) / 1000 / RAMP_UP);
      const down = smooth(remaining / SLOW_ZONE);
      const v = Math.max(SPEED * up * down, 30);

      pos = Math.min(max, pos + v * dt);
      expected = pos;
      window.scrollTo(0, pos);
      raf = requestAnimationFrame(tick);
    };

    stopRef.current = finish;
    STOP_EVENTS.forEach((e) => window.addEventListener(e, finish, { passive: true }));
    setRunning(true);
    raf = requestAnimationFrame(tick);
  }, []);

  useEffect(() => () => stopRef.current?.(), []);

  return { running, start, stop };
}
