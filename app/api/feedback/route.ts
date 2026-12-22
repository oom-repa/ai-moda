import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { saveFeedback } from "@/lib/feedback";
import { clip, isFeedbackKind } from "@/lib/feedback-format";
import { takeFeedbackSlot } from "@/lib/feedback-limit";

// Zpětná vazba z tlačítka „Zpětná vazba“ – funguje i bez přihlášení (veřejná cesta v proxy.ts).
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || !isFeedbackKind(body.kind) || body.kind === "hodnoceni" || !clip(body.message)) {
    return Response.json({ error: "Napište prosím pár slov." }, { status: 400 });
  }
  const user = await currentUser().catch(() => null);
  const limited = await takeFeedbackSlot(db(), request.headers, user?.id);
  if (limited) return Response.json({ ok: false, error: limited }, { status: 429 });
  await saveFeedback({ kind: body.kind, message: body.message, author: body.author, context: body.context });
  return Response.json({ ok: true });
}
