"use client";

import { useEffect, useState } from "react";

const HEX = "0123456789abcdef";

/** Shows a hash "decoding" from random characters into the real value. */
export default function ScrambleHash({ value, className }: { value: string; className?: string }) {
  const [text, setText] = useState(value);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const DURATION = 1100;
    const start = performance.now();
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / DURATION);
      const fixed = Math.floor(t * value.length);
      let out = value.slice(0, fixed);
      for (let i = fixed; i < value.length; i++) out += HEX[Math.floor(Math.random() * 16)];
      setText(out);
      if (t >= 1) clearInterval(id);
    };
    const id = setInterval(tick, 45);
    tick();
    return () => clearInterval(id);
  }, [value]);

  return <span className={className}>{text}</span>;
}
