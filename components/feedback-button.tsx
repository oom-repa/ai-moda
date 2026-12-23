"use client";

import { useEffect, useState } from "react";
import { DictateButton } from "@/components/dictate-button";
import { clientContext, installFeedbackCapture, loadAuthor, saveAuthor } from "@/lib/feedback-client";

const KINDS = [
  ["chyba", "Chyba"],
  ["napad", "Nápad"],
  ["dojem", "Dojem"],
] as const;

/** Tlačítko „Zpětná vazba“ na každé stránce (i bez přihlášení) a malý panel s formulářem. */
export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("chyba");
  const [message, setMessage] = useState("");
  const [author, setAuthor] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => installFeedbackCapture(), []);

  function show() {
    setAuthor(loadAuthor());
    setState("idle");
    setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    saveAuthor(author);
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, message, author, context: clientContext() }),
    }).catch(() => null);
    if (response?.ok) {
      setState("sent");
      setMessage("");
    } else {
      const body = (await response?.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Odeslání se nepovedlo, zkuste to prosím znovu.");
      setState("error");
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {open && (
        <form onSubmit={submit} className="card w-80 space-y-3 shadow-lg" data-testid="feedback-panel">
          <div className="flex items-center justify-between">
            <p className="font-serif text-xl">Zpětná vazba</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Zavřít" className="text-stone-500 hover:text-ink">
              ✕
            </button>
          </div>
          {state === "sent" ? (
            <p className="text-sm text-stone-700">Díky, máme to. Každá poznámka pomáhá.</p>
          ) : (
            <>
              <div className="flex gap-2">
                {KINDS.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setKind(value)}
                    className={kind === value ? "btn-primary px-3 py-1" : "btn px-3 py-1"}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={4}
                placeholder="Co nefunguje, co chybí, jak to na vás působí…"
                className="input text-sm"
              />
              <DictateButton onText={(t) => setMessage((m) => (m ? `${m} ${t}` : t))} />
              <input
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Kdo jste? (nepovinné)"
                className="input text-sm"
              />
              <p className="text-xs text-stone-500">
                Přiložíme adresu stránky, verzi appky, váš účet, prohlížeč a poslední chybu. Vaše fotky ne.
              </p>
              {state === "error" && <p className="text-sm text-red-700">{error}</p>}
              <button disabled={state === "sending"} className="btn-primary w-full">
                {state === "sending" ? "Odesílám…" : "Odeslat"}
              </button>
            </>
          )}
        </form>
      )}
      <button onClick={open ? () => setOpen(false) : show} className="btn-primary shadow-lg" data-testid="feedback-button">
        Zpětná vazba
      </button>
    </div>
  );
}
