// Jasná informace o tom, kam fotka putuje.
export function PrivacyNote() {
  const external = Boolean(process.env.REPLICATE_API_TOKEN);
  return (
    <p className="rounded-xl bg-blush px-4 py-3 text-sm text-stone-700">
      🔒 Fotky jsou uložené soukromě a vidíte je jen vy. Při zkoušení se vaše fotka a fotka oblečení{" "}
      {external
        ? "pošlou generační službě Replicate (virtual try-on model), která z nich vytvoří výsledek."
        : "zpracují ukázkovým (mock) generátorem přímo v této aplikaci – nikam se neposílají."}{" "}
      Smazáním účtu smažete všechny fotky.
    </p>
  );
}
