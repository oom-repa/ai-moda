// Prohlížečová část zpětné vazby: co se přiloží samo (stránka, okno, poslední chyba z konzole),
// odkaz `?od=jmeno` → cookie a zapamatované „Kdo jste“.
import type { ClientContext } from "@/lib/feedback-format";

let lastError: string | undefined;
let installed = false;

/** Začne sledovat chyby v konzoli (jednou za načtení stránky). */
export function installFeedbackCapture() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    lastError = args.map((a) => (a instanceof Error ? a.message : String(a))).join(" ").slice(0, 500);
    original(...args);
  };
  window.addEventListener("error", (e) => (lastError = e.message));
  window.addEventListener("unhandledrejection", (e) => (lastError = String(e.reason)));

  const od = new URLSearchParams(window.location.search).get("od");
  if (od) document.cookie = `od=${encodeURIComponent(od.slice(0, 80))}; path=/; max-age=${365 * 24 * 3600}; samesite=lax`;
}

export function clientContext(): ClientContext {
  return {
    pageUrl: window.location.href,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    consoleError: lastError,
  };
}

const AUTHOR_KEY = "feedback-author";
export const loadAuthor = () => (typeof window === "undefined" ? "" : localStorage.getItem(AUTHOR_KEY) ?? "");
export const saveAuthor = (value: string) => localStorage.setItem(AUTHOR_KEY, value.trim());

/** Otázka „Vypadá to věrohodně?“ se nabídne výrazně nejvýš jednou za návštěvu. */
const PROMPT_KEY = "feedback-prompt-shown";
export const promptAlreadyShown = () => sessionStorage.getItem(PROMPT_KEY) === "1";
export const markPromptShown = () => sessionStorage.setItem(PROMPT_KEY, "1");
