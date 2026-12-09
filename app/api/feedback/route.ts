import { saveFeedback } from "@/lib/feedback";
import { clip, isFeedbackKind } from "@/lib/feedback-format";

// Zpětná vazba z tlačítka „Zpětná vazba“ – funguje i bez přihlášení (veřejná cesta v proxy.ts).
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || !isFeedbackKind(body.kind) || body.kind === "hodnoceni" || !clip(body.message)) {
    return Response.json({ error: "Napište prosím pár slov." }, { status: 400 });
  }
  await saveFeedback({ kind: body.kind, message: body.message, author: body.author, context: body.context });
  return Response.json({ ok: true });
}
