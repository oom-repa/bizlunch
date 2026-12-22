"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentAccount, requireProfile } from "@/lib/access";
import { db } from "@/lib/db";
import { SOURCE_COOKIE, isKind, sendToGitHub, type FeedbackReport, type Kind } from "@/lib/feedback";
import { isParticipant } from "@/lib/queries";
import { feedback, lunchDemands, lunchFeedback } from "@/lib/schema";
import { takeFeedbackSlot } from "@/lib/feedback-limit";

// Zpětná vazba z appky. Funguje i bez přihlášení; token na GitHub zůstává na serveru.

export type ClientContext = { pageUrl: string; userAgent: string; viewport: string; lastError: string };

const ROLE_NAMES = { admin: "provozovatel", curator: "kurátor", member: "člen", applicant: "uchazeč", visitor: "bez přihlášky" } as const;
const clip = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const appVersion = () => (process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.APP_VERSION ?? "dev").slice(0, 12);

async function source() {
  return clip((await cookies()).get(SOURCE_COOKIE)?.value, 60);
}

/** Uloží hlášení do tabulky feedback a pošle ho do repa zpětné vazby. Nad limit jen vrátí hlášku. */
async function record(kind: Kind, message: string, ctx: ClientContext, who = "") {
  const account = await currentAccount().catch(() => null);
  const limited = await takeFeedbackSlot(db(), await headers(), account?.user.id);
  if (limited) return limited;
  const profile = account?.profile;
  const report: FeedbackReport = {
    kind,
    message: clip(message, 4000),
    who: clip(who, 120),
    source: await source(),
    pageUrl: clip(ctx.pageUrl, 500),
    appVersion: appVersion(),
    account: account ? account.user.email : "",
    role: !account ? "nepřihlášený" : profile ? ROLE_NAMES[account.role] : "bez profilu",
    userAgent: clip(ctx.userAgent, 300),
    viewport: clip(ctx.viewport, 30),
    lastError: clip(ctx.lastError, 1000),
  };
  const githubIssueUrl = await sendToGitHub(report);
  await db()
    .insert(feedback)
    .values({
      kind,
      message: report.message,
      who: report.who,
      source: report.source,
      pageUrl: report.pageUrl,
      appVersion: report.appVersion,
      userId: account?.user.id ?? null,
      userEmail: report.account,
      role: report.role,
      userAgent: report.userAgent,
      viewport: report.viewport,
      lastError: report.lastError,
      githubIssueUrl,
    });
  return null;
}

/** Tlačítko „Zpětná vazba“: typ, text, nepovinně kdo píše. */
export async function sendFeedback(input: { kind: string; message: string; who: string; ctx: ClientContext }) {
  if (!isKind(input.kind) || input.kind === "answer") throw new Error("Neznámý typ zpětné vazby.");
  if (!input.message.trim()) throw new Error("Napište prosím pár slov.");
  const error = await record(input.kind, input.message, input.ctx, input.who);
  return error ? { ok: false as const, error } : { ok: true as const };
}

/** Otázka po obědě: „Šli byste znovu?“ a „Zaplatili byste za takové obědy členství? Kolik?“ */
export async function answerLunchSurvey(
  lunchId: string,
  input: { again: boolean | null; pay: boolean | null; amount: string; note: string; ctx: ClientContext },
) {
  const me = await requireProfile();
  if (!(await isParticipant(lunchId, me.userId))) throw new Error("Odpovídat mohou jen účastníci obědu.");
  const values = {
    wouldGoAgain: input.again,
    wouldPay: input.pay,
    payAmount: clip(input.amount, 100),
    note: clip(input.note, 1000),
    source: await source(),
  };
  await db()
    .insert(lunchFeedback)
    .values({ lunchId, userId: me.userId, ...values })
    .onConflictDoUpdate({ target: [lunchFeedback.lunchId, lunchFeedback.userId], set: values });

  const yesNo = (v: boolean | null) => (v === null ? "bez odpovědi" : v ? "ano" : "ne");
  const summary = [
    `Po obědě – šel/šla by znovu: ${yesNo(input.again)}`,
    `Zaplatil/a by členství: ${yesNo(input.pay)}${values.payAmount ? ` (kolik: ${values.payAmount})` : ""}`,
    values.note && `Poznámka: ${values.note}`,
  ]
    .filter(Boolean)
    .join("\n");
  await record("answer", summary, input.ctx, me.name);
  revalidatePath(`/obed/${lunchId}`);
  return { ok: true };
}

/** Prázdný feed: „Kdy a kde byste chtěli jít?“ – ukládá se jako poptávka. */
export async function saveDemand(form: FormData) {
  const me = await requireProfile();
  const [city, district] = clip(form.get("place"), 120).split("|");
  await db()
    .insert(lunchDemands)
    .values({
      userId: me.userId,
      city: city ?? "",
      district: district ?? "",
      whenText: clip(form.get("when"), 200),
      note: clip(form.get("note"), 1000),
      source: await source(),
    });
  redirect("/?poptavka=ok");
}
