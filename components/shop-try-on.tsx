"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { prepareVisitorUpload, startVisitorTryOn } from "@/app/obchod/actions";
import { BeforeAfter } from "@/components/before-after";
import { progressPercent, secondsLeft, STATUS_LABELS, type JobStatus } from "@/lib/fashion";
import { uploadImage } from "@/lib/upload-client";

type JobState = { status: JobStatus; error: string | null; elapsedMs: number; expectedMs: number; resultUrl: string | null };

/**
 * „Vyzkoušet na sobě“ na produktové stránce ukázkového e-shopu (i ve vloženém iframe):
 * nahraju fotku nebo vezmu ukázkovou postavu → průběh → výsledek s posuvníkem u produktu. Bez registrace.
 */
export function ShopTryOn({ productId, external, compact = false }: { productId: string; external: boolean; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [run, setRun] = useState<{ jobId: string; personUrl: string } | null>(null);
  const [job, setJob] = useState<JobState | null>(null);
  const finished = job?.status === "done" || job?.status === "failed";

  useEffect(() => {
    if (!run || finished) return;
    const timer = setInterval(async () => {
      const response = await fetch(`/api/obchod/zkousky/${run.jobId}`);
      if (response.ok) setJob(await response.json());
    }, 2000);
    return () => clearInterval(timer);
  }, [run, finished]);

  async function start(file?: File) {
    setPending(true);
    setError("");
    try {
      const key = file ? await uploadImage(file, "person", prepareVisitorUpload) : null;
      const result = await startVisitorTryOn(productId, key);
      if ("error" in result) setError(result.error ?? "Nepovedlo se");
      else {
        setJob({ status: "queued", error: null, elapsedMs: 0, expectedMs: 8000, resultUrl: null });
        setRun(result);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setPending(false);
  }

  function reset() {
    setRun(null);
    setJob(null);
    setError("");
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-primary w-full py-3 text-base" data-testid="shop-try-on">
        Vyzkoušet na sobě
      </button>
    );
  }

  if (run && job) {
    if (job.status === "done" && job.resultUrl) {
      return (
        <div className="space-y-3">
          <BeforeAfter before={run.personUrl} after={job.resultUrl} />
          {!external && (
            <p className="text-center text-xs text-stone-500">Ukázkový generátor – obrázky jsou jen složené, ne skutečné AI.</p>
          )}
          <button onClick={reset} className="btn w-full">
            Zkusit jinou fotku
          </button>
        </div>
      );
    }
    if (job.status === "failed") {
      return (
        <div className="card space-y-3 text-center" role="alert">
          <p className="font-serif text-xl">Tohle se nepovedlo</p>
          <p className="text-stone-600">{job.error ?? "Neznámá chyba"}</p>
          <button onClick={reset} className="btn-primary">
            Zkusit znovu
          </button>
        </div>
      );
    }
    const percent = progressPercent(job.status, job.elapsedMs, job.expectedMs);
    const left = secondsLeft(job.elapsedMs, job.expectedMs);
    return (
      <div className="space-y-3">
        <div className="relative mx-auto max-w-xs">
          <img src={run.personUrl} alt="Vaše fotka" className="photo opacity-60" />
          <span className="absolute inset-0 m-auto h-fit w-fit animate-pulse rounded-full bg-white/90 px-4 py-2 font-serif text-xl" role="status">
            {STATUS_LABELS[job.status]}…
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-stone-200">
          <div className="h-full bg-accent transition-all duration-1000" style={{ width: `${percent}%` }} />
        </div>
        <p className="text-center text-sm text-stone-500">
          {percent} % · {left > 0 ? `odhad ještě asi ${left} s` : "už to bude…"}
        </p>
      </div>
    );
  }

  return (
    <div className="card space-y-3" data-testid="shop-try-on-panel">
      <p className="font-serif text-xl">Jak vám to padne?</p>
      {!compact && (
        <p className="text-sm text-stone-600">
          Nahrajte fotku celé postavy zepředu (stojíte rovně, celé tělo v záběru, jednoduché pozadí). Bez registrace.
        </p>
      )}
      <label className={`btn-primary block cursor-pointer text-center ${pending ? "opacity-50" : ""}`}>
        {pending ? "Nahrávám…" : "Nahrát svou fotku"}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          disabled={pending}
          data-testid="shop-person-file"
          onChange={(e) => start(e.target.files?.[0])}
        />
      </label>
      <button onClick={() => start()} disabled={pending} className="btn w-full">
        Použít ukázkovou postavu
      </button>
      <p className="text-xs text-stone-500">
        🔒 Fotka se použije jen pro toto zkoušení a vidíte ji jen vy.{" "}
        {external
          ? "Pošle se generační službě, která z ní vytvoří výsledek."
          : "V ukázce ji zpracuje ukázkový generátor přímo v této aplikaci, nikam se neposílá."}
        {!compact && (
          <>
            {" "}
            <Link href="/o-demu" className="underline">
              Co je v demu skutečné
            </Link>
          </>
        )}
      </p>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
