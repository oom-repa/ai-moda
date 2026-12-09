import { CATEGORIES, type Category } from "@/lib/fashion";
import type { CategoryStat } from "@/lib/feedback-format";

/** Podíl věrohodných výsledků podle kategorie oblečení (hodnocení všech uživatelů). */
export function PlausibilityStats({ stats }: { stats: CategoryStat[] }) {
  if (stats.length === 0) return null;
  const label = (c: string) => CATEGORIES[c as Category] ?? "Ostatní";
  return (
    <section className="card space-y-3" data-testid="plausibility-stats">
      <h2 className="text-xl">Věrohodnost podle kategorie</h2>
      <p className="text-xs text-stone-500">Podíl výsledků, které hodnotitelé označili 👍 (všechna hodnocení v appce).</p>
      <ul className="space-y-2">
        {stats.map((s) => (
          <li key={s.category} className="grid grid-cols-[8rem_1fr_6rem] items-center gap-3 text-sm">
            <span>{label(s.category)}</span>
            <span className="h-2 overflow-hidden rounded-full bg-stone-200">
              <span className="block h-full bg-accent" style={{ width: `${s.share}%` }} />
            </span>
            <span className="text-right tabular-nums">
              {s.share} % <span className="text-stone-500">({s.plausible}/{s.total})</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
