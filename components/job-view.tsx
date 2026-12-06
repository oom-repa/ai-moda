"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { retryTryOn } from "@/app/actions";
import { BeforeAfter } from "@/components/before-after";
import { progressPercent, secondsLeft, STATUS_LABELS, type JobStatus } from "@/lib/fashion";

type JobState = { status: JobStatus; error: string | null; elapsedMs: number; expectedMs: number; resultUrl: string | null };

/** Průběh try-onu: ptá se serveru na stav každé 2 s, dokud job neskončí. */
export function JobView({ jobId, personUrl, initial }: { jobId: string; personUrl: string; initial: JobState }) {
  const router = useRouter();
  const [job, setJob] = useState(initial);
  const [retrying, setRetrying] = useState(false);
  const finished = job.status === "done" || job.status === "failed";

  useEffect(() => {
    if (finished) return;
    const timer = setInterval(async () => {
      const response = await fetch(`/api/jobs/${jobId}`);
      if (!response.ok) return;
      const next: JobState = await response.json();
      setJob(next);
      if (next.status === "done") router.refresh(); // zobrazí akce k výsledku (oblíbené, stažení…)
    }, 2000);
    return () => clearInterval(timer);
  }, [jobId, finished, router]);

  async function retry() {
    setRetrying(true);
    try {
      const result = await retryTryOn(jobId);
      if (result?.error) setJob({ ...job, error: result.error });
      else setJob({ ...job, status: "queued", error: null, elapsedMs: 0 });
    } catch (e) {
      setJob({ ...job, error: e instanceof Error ? e.message : String(e) });
    }
    setRetrying(false);
  }

  if (job.status === "done" && job.resultUrl) {
    return <BeforeAfter before={personUrl} after={job.resultUrl} />;
  }

  if (job.status === "failed") {
    return (
      <div className="card mx-auto max-w-md space-y-3 text-center" role="alert">
        <p className="font-serif text-2xl">Tohle se nepovedlo</p>
        <p className="text-stone-600">{job.error ?? "Neznámá chyba"}</p>
        <button onClick={retry} disabled={retrying} className="btn-primary">
          {retrying ? "Spouštím…" : "Zkusit znovu"}
        </button>
      </div>
    );
  }

  const percent = progressPercent(job.status, job.elapsedMs, job.expectedMs);
  const left = secondsLeft(job.elapsedMs, job.expectedMs);
  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="relative">
        <img src={personUrl} alt="Vaše fotka" className="photo opacity-60" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="animate-pulse rounded-full bg-white/90 px-4 py-2 font-serif text-xl" role="status" data-testid="job-status">
            {STATUS_LABELS[job.status]}…
          </span>
        </div>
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
