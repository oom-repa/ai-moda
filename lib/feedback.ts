import { headers } from "next/headers";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEMO_EMAIL } from "@/lib/demo-account";
import { clip, DEFAULT_FEEDBACK_REPO, FEEDBACK_LABEL, issueBody, issueTitle, type ClientContext, type FeedbackRecord } from "@/lib/feedback-format";
import { feedback } from "@/lib/schema";
import { GITHUB_TIMEOUT_MS } from "@/lib/feedback-limit";

// Uložení zpětné vazby: vždy do tabulky `feedback`, a když je FEEDBACK_GITHUB_TOKEN, i jako issue
// do soukromého repa (FEEDBACK_GITHUB_REPO, výchozí oom-repa/zpetna-vazba) se štítkem appky.
// Token zůstává na serveru; obsah zpětné vazby nikdy nepatří do (veřejného) repa appky.

export const REFERRER_COOKIE = "od";

/** Verze appky = commit (Vercel ho dává do env). */
export const appVersion = () => (process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.APP_VERSION ?? "dev").slice(0, 12);

type Input = Omit<FeedbackRecord, "appVersion" | "userEmail" | "userRole" | "userAgent" | "referrer" | "pageUrl" | "viewport" | "consoleError"> & {
  context?: ClientContext;
  jobId?: string;
};

export async function saveFeedback(input: Input) {
  const [user, h] = await Promise.all([currentUser(), headers()]);
  const cookie = h.get("cookie") ?? "";
  const referrer = decodeURIComponent(cookie.match(/(?:^|;\s*)od=([^;]*)/)?.[1] ?? "") || null;
  const record: FeedbackRecord = {
    ...input,
    message: clip(input.message),
    author: clip(input.author, 120) || null,
    referrer: clip(referrer, 120) || null,
    pageUrl: clip(input.context?.pageUrl, 500) || null,
    viewport: clip(input.context?.viewport, 40) || null,
    consoleError: clip(input.context?.consoleError, 500) || null,
    appVersion: appVersion(),
    userEmail: user?.email ?? null,
    userRole: user ? (user.email === DEMO_EMAIL ? "demo" : "uživatel") : null,
    userAgent: clip(h.get("user-agent"), 300) || null,
  };

  const githubIssueUrl = await createIssue(record).catch((error) => {
    console.error("feedback: issue se nepodařilo založit", error);
    return null;
  });

  await db()
    .insert(feedback)
    .values({
      kind: record.kind,
      message: record.message,
      author: record.author,
      referrer: record.referrer,
      pageUrl: record.pageUrl,
      appVersion: record.appVersion,
      userId: user?.id ?? null,
      userEmail: record.userEmail,
      userRole: record.userRole,
      userAgent: record.userAgent,
      viewport: record.viewport,
      consoleError: record.consoleError,
      jobId: input.jobId ?? null,
      photosAttached: Boolean(record.photos?.length),
      githubIssueUrl,
    });
}

async function createIssue(record: FeedbackRecord): Promise<string | null> {
  const token = process.env.FEEDBACK_GITHUB_TOKEN;
  if (!token) return null;
  const repo = process.env.FEEDBACK_GITHUB_REPO || DEFAULT_FEEDBACK_REPO;
  const post = (labels?: string[]) =>
    fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title: issueTitle(record), body: issueBody(record), labels }),
    });
  let response = await post([FEEDBACK_LABEL]);
  if (response.status === 422 || response.status === 403) response = await post(); // štítek nejde založit → bez něj
  if (!response.ok) throw new Error(`GitHub ${response.status}: ${await response.text()}`);
  return ((await response.json()) as { html_url: string }).html_url;
}
