"use client";

import { useState } from "react";

/** Posuvník před/po: vlevo originál, vpravo výsledek. */
export function BeforeAfter({ before, after }: { before: string; after: string }) {
  const [position, setPosition] = useState(50);

  return (
    <div className="relative mx-auto aspect-[3/4] w-full max-w-md select-none overflow-hidden rounded-2xl bg-blush">
      <img src={after} alt="Výsledek" className="absolute inset-0 h-full w-full object-cover" />
      <img
        src={before}
        alt="Originál"
        className="absolute inset-0 h-full w-full object-cover"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      />
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${position}%` }} />
      <span className="absolute left-3 top-3 rounded-full bg-black/50 px-2 text-xs text-white">Před</span>
      <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2 text-xs text-white">Po</span>
      <input
        type="range"
        min={0}
        max={100}
        value={position}
        onChange={(e) => setPosition(Number(e.target.value))}
        aria-label="Posuvník před/po"
        className="absolute inset-x-4 bottom-4 accent-white"
      />
    </div>
  );
}
