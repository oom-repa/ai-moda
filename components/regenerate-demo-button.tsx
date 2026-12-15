"use client";

import { useState } from "react";
import { regenerateDemo } from "@/app/actions";

/** „Přegenerovat demo data“: po potvrzení smaže demo data a nahraje výchozí sadu znovu. */
export function RegenerateDemoButton() {
  const [state, setState] = useState<"idle" | "pending" | "error">("idle");

  async function run() {
    if (!confirm("Smazat všechna demo data (šatník, zkoušky, galerii i zkoušení v ukázkovém e-shopu) a nahrát výchozí sadu znovu?")) return;
    setState("pending");
    try {
      await regenerateDemo();
      window.location.replace("/");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="space-y-2">
      <button onClick={run} disabled={state === "pending"} className="btn" data-testid="regenerate-demo">
        {state === "pending" ? "Přegenerovávám…" : "Přegenerovat demo data"}
      </button>
      {state === "error" && <p className="text-sm text-red-700">Nepovedlo se, zkuste to prosím znovu.</p>}
    </div>
  );
}
