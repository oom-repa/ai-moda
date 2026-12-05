// Instruktážní ilustrace a checklist kvality fotky postavy.

const CHECKLIST = [
  "Celá postava od hlavy po kotníky",
  "Stojíte čelně, ruce volně podél těla",
  "Dobré světlo, bez ostrých stínů",
  "Jednoduché pozadí, nikdo další v záběru",
  "Přiléhavější oblečení, ať je vidět postava",
  "Fotka na výšku, ostrá",
];

export function PhotoGuide() {
  return (
    <div className="card flex flex-col gap-5 sm:flex-row">
      <svg viewBox="0 0 120 160" className="mx-auto h-48 shrink-0" aria-label="Ukázka správné fotky">
        <rect x="2" y="2" width="116" height="156" rx="10" fill="#f4ebe6" stroke="#1c1917" strokeDasharray="4 3" />
        <circle cx="60" cy="28" r="11" fill="#1c1917" />
        <path d="M44 44 h32 l6 46 h-9 l-3 -30 v86 h-9 v-46 h-2 v46 h-9 v-86 l-3 30 h-9 z" fill="#1c1917" transform="translate(0 -2) scale(1 0.95)" />
        <text x="60" y="154" fontSize="9" textAnchor="middle" fill="#9f3a2e">čelně · celá postava</text>
      </svg>
      <div>
        <h2 className="mb-2 text-xl">Jak vyfotit postavu</h2>
        <ul className="space-y-1 text-stone-700">
          {CHECKLIST.map((item) => (
            <li key={item}>✓ {item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
