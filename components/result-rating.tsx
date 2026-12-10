"use client";

import { useEffect, useState, useTransition } from "react";
import { rateResult } from "@/app/actions";
import { DictateButton } from "@/components/dictate-button";
import { clientContext, loadAuthor, markPromptShown, promptAlreadyShown, saveAuthor } from "@/lib/feedback-client";
import { RATING_REASONS, type RatingReason } from "@/lib/feedback-format";

type Rating = { plausible: boolean; reason: RatingReason | null } | null;

/**
 * „Vypadá to věrohodně?“ – palec nahoru/dolů, při palci dolů důvod jedním klikem.
 * `prominent` (detail výsledku): výrazná karta s nepovinnou větou a přiložením fotek,
 * nabídne se nejvýš jednou za návštěvu a jde zavřít; jinak (a v galerii) jen kompaktní palce.
 */
export function ResultRating({ jobId, initial, prominent = false }: { jobId: string; initial: Rating; prominent?: boolean }) {
  const [rating, setRating] = useState<Rating>(initial);
  const [expanded, setExpanded] = useState(false);
  const [comment, setComment] = useState("");
  const [author, setAuthor] = useState("");
  const [attachPhotos, setAttachPhotos] = useState(false);
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  // Výrazná otázka jen u nehodnoceného výsledku a jen jednou za návštěvu.
  useEffect(() => {
    if (!prominent || initial || promptAlreadyShown()) return;
    markPromptShown();
    setExpanded(true); // eslint-disable-line react-hooks/set-state-in-effect -- sessionStorage je jen v prohlížeči
    setAuthor(loadAuthor());
  }, [prominent, initial]);

  function save(next: NonNullable<Rating>, extra: { comment?: string; attachPhotos?: boolean } = {}) {
    setRating(next);
    startTransition(() =>
      rateResult(jobId, { ...next, ...extra, author: author || loadAuthor(), context: clientContext() }),
    );
  }

  function sendDetail() {
    if (!rating) return;
    saveAuthor(author);
    save(rating, { comment, attachPhotos });
    setSent(true);
  }

  const thumbs = (
    <div className="flex flex-wrap items-center gap-2" data-testid="rating">
      <span className="text-sm text-stone-600">Vypadá to věrohodně?</span>
      <button
        type="button"
        aria-label="Věrohodné"
        aria-pressed={rating?.plausible === true}
        onClick={() => save({ plausible: true, reason: null })}
        className={rating?.plausible === true ? "btn-primary px-3 py-1" : "btn px-3 py-1"}
      >
        👍
      </button>
      <button
        type="button"
        aria-label="Nevěrohodné"
        aria-pressed={rating?.plausible === false}
        onClick={() => save({ plausible: false, reason: rating?.plausible === false ? rating.reason : null })}
        className={rating?.plausible === false ? "btn-primary px-3 py-1" : "btn px-3 py-1"}
      >
        👎
      </button>
      {pending && <span className="text-xs text-stone-400">ukládám…</span>}
    </div>
  );

  const reasons = rating?.plausible === false && (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-stone-500">Co nesedí?</span>
      {(Object.entries(RATING_REASONS) as [RatingReason, string][]).map(([value, label]) => (
        <button
          key={value}
          type="button"
          onClick={() => save({ plausible: false, reason: value })}
          className={rating.reason === value ? "btn-primary px-3 py-1 text-xs" : "btn px-3 py-1 text-xs"}
        >
          {label}
        </button>
      ))}
    </div>
  );

  if (!prominent || !expanded) {
    return (
      <div className="space-y-2">
        {thumbs}
        {reasons}
      </div>
    );
  }

  return (
    <div className="card relative mx-auto max-w-md space-y-3" data-testid="rating-prompt">
      <button type="button" onClick={() => setExpanded(false)} aria-label="Zavřít" className="absolute right-3 top-2 text-stone-500 hover:text-ink">
        ✕
      </button>
      {thumbs}
      {reasons}
      {rating &&
        (sent ? (
          <p className="text-sm text-stone-700">Díky za hodnocení.</p>
        ) : (
          <div className="space-y-2">
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
              placeholder="Chcete něco dodat? (nepovinné)"
              className="input text-sm"
            />
            <DictateButton onText={(t) => setComment((c) => (c ? `${c} ${t}` : t))} />
            <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Kdo jste? (nepovinné)" className="input text-sm" />
            <label className="flex items-start gap-2 text-sm text-stone-700">
              <input type="checkbox" checked={attachPhotos} onChange={(e) => setAttachPhotos(e.target.checked)} className="mt-1" />
              Přiložit k hodnocení fotky (moje postava, oblečení a výsledek), aby se dalo zjistit, co nesedí.
            </label>
            <button type="button" onClick={sendDetail} disabled={pending || (!comment.trim() && !attachPhotos)} className="btn-primary">
              Odeslat
            </button>
          </div>
        ))}
    </div>
  );
}
