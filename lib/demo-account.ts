import { DEMO_ACCOUNTS as ACCOUNTS } from "./demo-accounts.mjs";

/**
 * Demo účty pro zájemce, jeden pro každou roli: `zakaznice.eva` (zákaznice e-shopu) a `eshop.modnidum`
 * (e-shop Módní dům), heslo vždy `demo`. Skrytý alias `demo` vede na zákaznici.
 * Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server (app/api/auth/[...path]) před přihlášením
 * přeloží demo jméno a `demo` na technický e-mail účtu a společné heslo z env `DEMO_PASSWORD`.
 * Účty zakládá produkční build (scripts/demo-accounts.mjs) a pojistkou i první přihlášení (app/api/auth).
 */
export const DEMO_PASSWORD_INPUT = "demo";

export type Role = "zakaznice" | "eshop";

export const DEMO_ACCOUNTS = ACCOUNTS satisfies readonly {
  login: string;
  email: string;
  aliases: readonly string[];
  role: Role;
  name: string;
  title: string;
  description: string;
}[];

export type DemoAccount = (typeof DEMO_ACCOUNTS)[number];

/** Původní sdílené jméno `demo` → zákaznice. */
export const DEMO_LOGIN = "demo";
export const DEMO_EMAIL = DEMO_ACCOUNTS[0].email;
export const DEMO_EMAILS: readonly string[] = DEMO_ACCOUNTS.map((a) => a.email);

/** Demo účet podle e-mailu, nebo null. */
export function demoAccountByEmail(email: string | null | undefined): DemoAccount | null {
  const address = (email ?? "").trim().toLowerCase();
  return DEMO_ACCOUNTS.find((account) => account.email === address) ?? null;
}

/** Demo účet podle přihlašovacího jména (i skrytého aliasu `demo`), nebo null. */
export function demoAccountByLogin(login: string): DemoAccount | null {
  const name = login.trim().toLowerCase();
  return (
    DEMO_ACCOUNTS.find((account) => account.login === name || (account.aliases as readonly string[]).includes(name)) ??
    null
  );
}

/** Role uživatele: demo e-shop podle e-mailu, všichni ostatní jsou zákazníci. */
export function roleOf(email: string | null | undefined): Role {
  return demoAccountByEmail(email)?.role ?? "zakaznice";
}

/** Demo jméno + `demo` → e-mail demo účtu a `demoPassword`; jinak (i bez `demoPassword`) beze změny. */
export function resolveDemoLogin(
  email: string,
  password: string,
  demoPassword: string | undefined,
): { email: string; password: string } {
  const account = demoAccountByLogin(email);
  if (demoPassword && account && password === DEMO_PASSWORD_INPUT) {
    return { email: account.email, password: demoPassword };
  }
  return { email, password };
}
