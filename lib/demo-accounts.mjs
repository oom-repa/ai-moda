// Demo účty pro zájemce, jeden pro každou roli; heslo pro všechny `demo`.
// Čisté JS bez závislostí, ať ho použije appka (lib/demo-account.ts) i build (scripts/demo-accounts.mjs).
// E-maily jsou jen technické, uživatel je nevidí ani nezadává. `aliases` = skrytá přihlašovací jména
// (původní sdílené `demo` vede na zákaznici).

export const DEMO_ACCOUNTS = /** @type {const} */ ([
  {
    login: "zakaznice.eva",
    email: "demo@ai-moda-demo.cz",
    aliases: ["demo"],
    role: "zakaznice",
    name: "Eva Nováková",
    title: "zákaznice Eva",
    description: "Má šatník s oblečením a ukázkovou postavu, zkouší si kusy na sobě a výsledky porovnává v galerii.",
  },
  {
    login: "eshop.modnidum",
    email: "eshop@ai-moda-demo.invalid",
    aliases: [],
    role: "eshop",
    name: "Módní dům",
    title: "e-shop Módní dům",
    description: "Vidí své produkty s tlačítkem „Vyzkoušet na sobě“, kolik si je zákazníci zkusili a kód pro vložení na vlastní web.",
  },
]);

/**
 * SQL, které demo účty v Neon Auth označí jako ověřené (kdyby Neon Auth vyžadoval ověření e-mailu).
 * Sloupec se hledá v information_schema, takže při jiném schématu nic nerozbije. E-maily jsou konstanty z kódu.
 */
export function demoVerifiedSql() {
  const emails = DEMO_ACCOUNTS.map((a) => `'${a.email}'`).join(", ");
  return `DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'neon_auth' AND table_name = 'user' AND column_name = 'emailVerified') THEN
    UPDATE neon_auth."user" SET "emailVerified" = true WHERE lower(email) IN (${emails}) AND "emailVerified" IS NOT TRUE;
  ELSIF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'neon_auth' AND table_name = 'user' AND column_name = 'email_verified') THEN
    UPDATE neon_auth."user" SET email_verified = true WHERE lower(email) IN (${emails}) AND email_verified IS NOT TRUE;
  END IF;
END $$;`;
}
