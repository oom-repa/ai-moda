"use client";

import Link from "next/link";
import { useState } from "react";

/** Výběr dvou výsledků z galerie k porovnání vedle sebe. */
export function ComparePicker({ items }: { items: { id: string; label: string; url: string }[] }) {
  const [selected, setSelected] = useState<string[]>([]);

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id].slice(-2)));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-stone-600">Vyberte dva výsledky k porovnání ({selected.length}/2)</span>
        {selected.length === 2 && (
          <Link href={`/galerie/porovnat?a=${selected[0]}&b=${selected[1]}`} className="btn-primary">
            Porovnat vedle sebe
          </Link>
        )}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => toggle(item.id)}
            aria-pressed={selected.includes(item.id)}
            title={item.label}
            className={`w-20 shrink-0 rounded-xl ring-2 ${selected.includes(item.id) ? "ring-accent" : "ring-transparent"}`}
          >
            <img src={item.url} alt={item.label} className="aspect-[3/4] w-full rounded-xl object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
