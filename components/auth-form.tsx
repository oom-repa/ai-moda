"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_INPUT } from "@/lib/demo-account";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  // onSubmit místo `action`: React po akci formulář vyprázdní a po špatném hesle by zmizel i e-mail.
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await send(String(form.get("email")), String(form.get("password")), String(form.get("name")));
  }

  async function send(email: string, password: string, name = "") {
    setPending(true);
    setError("");
    try {
      // @neon/auth při chybě (např. špatné heslo) výjimku vyhazuje, jindy ji vrací v `error`.
      const { error } =
        mode === "sign-up"
          ? await authClient.signUp.email({ email, password, name })
          : await authClient.signIn.email({ email, password });
      if (error) throw error;
      window.location.replace("/");
    } catch (e) {
      const message = (e as { message?: string } | null)?.message ?? "";
      setError(message === "Invalid email or password" ? "Špatný e-mail nebo heslo" : message || "Nepovedlo se");
      setPending(false);
    }
  }

  return (
    <div className="mx-auto mt-10 flex max-w-md flex-col gap-6 px-4">
      {mode === "sign-in" && (
        <section className="flex flex-col gap-2" data-testid="demo-logins">
          <h1 className="text-3xl">Vyzkoušejte demo</h1>
          <p className="text-sm text-stone-600">Jedním kliknutím, bez registrace. Každá role má vlastní účet.</p>
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.login}
              type="button"
              disabled={pending}
              onClick={() => send(account.login, DEMO_PASSWORD_INPUT)}
              className="card flex flex-col items-start gap-1 text-left hover:ring-ink disabled:opacity-50"
            >
              <span className="font-semibold">Vyzkoušet jako {account.title}</span>
              <span className="text-sm text-stone-600">{account.description}</span>
            </button>
          ))}
          <p className="text-xs text-stone-500">
            Ručně: jméno <strong>{DEMO_ACCOUNTS.map((a) => a.login).join(" / ")}</strong>, heslo{" "}
            <strong>{DEMO_PASSWORD_INPUT}</strong>. Bez přihlášení:{" "}
            <Link href="/obchod" className="underline">
              ukázkový e-shop
            </Link>{" "}
            ·{" "}
            <Link href="/o-demu" className="underline">
              O tomto demu
            </Link>
          </p>
        </section>
      )}

      <form onSubmit={submit} className="flex flex-col gap-3">
        <h2 className={mode === "sign-up" ? "text-3xl" : "text-xl"}>{mode === "sign-up" ? "Registrace" : "Přihlášení vlastním účtem"}</h2>
        {mode === "sign-up" && <input name="name" placeholder="Jméno" required className="input" />}
        <input
          name="email"
          type={mode === "sign-up" ? "email" : "text"}
          inputMode="email"
          autoComplete="username"
          placeholder={mode === "sign-up" ? "E-mail" : "E-mail nebo demo jméno"}
          aria-label={mode === "sign-up" ? "E-mail" : "E-mail nebo demo jméno"}
          required
          className="input"
        />
        <input
          name="password"
          type="password"
          autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
          placeholder={mode === "sign-up" ? "Heslo (aspoň 8 znaků)" : "Heslo"}
          aria-label="Heslo"
          minLength={mode === "sign-up" ? 8 : undefined}
          required
          className="input"
        />
        {error && <p className="text-red-600">{error}</p>}
        <button disabled={pending} className="btn-primary">
          {pending ? "Přihlašuji…" : mode === "sign-up" ? "Zaregistrovat" : "Přihlásit"}
        </button>
        {mode === "sign-up" ? (
          <Link href="/auth/sign-in" className="text-sm text-stone-500">
            Už mám účet
          </Link>
        ) : (
          <Link href="/auth/sign-up" className="text-sm text-stone-500">
            Nemám účet – registrace (jen pro pozvané)
          </Link>
        )}
      </form>
    </div>
  );
}
