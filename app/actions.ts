"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin, requireCurator, requireProfile } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { db, pool } from "@/lib/db";
import { demoAdminMayModerate } from "@/lib/demo-account";
import { isDemoUser } from "@/lib/demo-data";
import { resetDemoData } from "@/lib/demo-reset";
import { SOURCE_COOKIE } from "@/lib/feedback";
import { isParticipant } from "@/lib/queries";
import { canCurate, canInvite, canSetStatus, isPast, mergeTags, statusAfterApprove, TABLE_DEFAULT, TABLE_MAX, TABLE_MIN } from "@/lib/rules";
import {
  clubApplications,
  lunchInvitations,
  lunchParticipants,
  lunches,
  membershipInterest,
  postReviews,
  profiles,
  reports,
} from "@/lib/schema";

// Všechny zápisy. Oprávnění („RLS“ ze zadání) se kontrolují tady na serveru.

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export async function saveProfile(form: FormData) {
  const user = await requireUser();
  if (form.get("rules") !== "on") throw new Error("Bez souhlasu s pravidly to nejde.");
  const values = {
    name: str(form, "name"),
    position: str(form, "position"),
    company: str(form, "company"),
    industry: str(form, "industry"),
    bio: str(form, "bio").slice(0, 140),
    interests: mergeTags(form.getAll("interests").map(String), str(form, "customInterests")),
    city: str(form, "city"),
    districts: form.getAll("districts").map(String),
    phone: str(form, "phone"),
    email: str(form, "email") || user.email,
  };
  await db()
    .insert(profiles)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: profiles.userId, set: values });
  redirect("/");
}

// --- Klub ---

/** Přihláška do klubu: kdo jsem, co dělám, koho chci potkat, téma. Odmítnutou lze podat znovu. */
export async function submitApplication(form: FormData) {
  const me = await requireProfile();
  const values = {
    about: str(form, "about").slice(0, 500),
    work: str(form, "work").slice(0, 500),
    wantToMeet: str(form, "wantToMeet").slice(0, 500),
    topic: str(form, "topic"),
    status: "pending" as const,
    decidedBy: null,
    decidedAt: null,
    createdAt: new Date(),
  };
  if (!values.about || !values.work || !values.wantToMeet) throw new Error("Vyplňte prosím všechna pole přihlášky.");
  const [existing] = await db().select().from(clubApplications).where(eq(clubApplications.userId, me.userId));
  if (existing?.status === "approved") redirect("/");
  await db()
    .insert(clubApplications)
    .values({ userId: me.userId, ...values })
    .onConflictDoUpdate({ target: clubApplications.userId, set: values });
  revalidatePath("/");
  redirect("/");
}

/** Kurátor přihlášku přijme (z uchazeče je člen) nebo odmítne. */
export async function decideApplication(userId: string, approve: boolean) {
  const curator = await requireCurator();
  await assertDemoAdminMay(curator.userId, userId);
  await db()
    .update(clubApplications)
    .set({ status: approve ? "approved" : "rejected", decidedBy: curator.userId, decidedAt: new Date() })
    .where(eq(clubApplications.userId, userId));
  revalidatePath("/kurator");
}

/** Kurátor sestaví stůl (termín, místo, téma, 4–8 míst) a pošle pozvánky vybraným členům. */
export async function createTable(form: FormData) {
  const curator = await requireCurator();
  const capacity = Math.min(TABLE_MAX, Math.max(TABLE_MIN, Number(form.get("capacity")) || TABLE_DEFAULT));
  const picked = [...new Set(form.getAll("invite").map(String))];
  if (picked.length === 0) throw new Error("Vyberte aspoň jednoho člena, kterého pozvat.");
  if (picked.length > capacity) throw new Error(`Ke stolu pro ${capacity} lidí můžete pozvat nejvýš ${capacity} členů.`);

  // Pozvat jde jen schválené členy bez štítku prodeje a blokace; demo kurátor jen ukázkové členy.
  const candidates = await db()
    .select({ userId: profiles.userId, salesFlags: profiles.salesFlags, banned: profiles.banned })
    .from(clubApplications)
    .innerJoin(profiles, eq(profiles.userId, clubApplications.userId))
    .where(and(eq(clubApplications.status, "approved"), inArray(clubApplications.userId, picked)));
  const invitees: string[] = [];
  for (const c of candidates.filter(canInvite)) {
    if (await mayTouch(curator.userId, c.userId)) invitees.push(c.userId);
  }
  if (invitees.length === 0) throw new Error("Nikoho z vybraných nejde pozvat.");

  const id = await db().transaction(async (tx) => {
    const [lunch] = await tx
      .insert(lunches)
      .values({
        hostId: curator.userId,
        kind: "club",
        topic: str(form, "topic"),
        date: str(form, "date"),
        time: str(form, "time"),
        city: str(form, "city"),
        district: str(form, "district"),
        placeText: str(form, "placeText"),
        capacity,
        note: str(form, "note"),
      })
      .returning({ id: lunches.id });
    await tx.insert(lunchInvitations).values(invitees.map((userId) => ({ lunchId: lunch.id, userId })));
    return lunch.id;
  });
  revalidatePath("/kurator");
  redirect(`/obed/${id}`);
}

/** Člen pozvánku potvrdí (stane se účastníkem stolu) nebo odmítne. */
export async function respondInvitation(lunchId: string, accept: boolean) {
  const me = await requireProfile();
  await db().transaction(async (tx) => {
    const [row] = await tx
      .select({ invitation: lunchInvitations, lunch: lunches })
      .from(lunchInvitations)
      .innerJoin(lunches, eq(lunches.id, lunchInvitations.lunchId))
      .where(and(eq(lunchInvitations.lunchId, lunchId), eq(lunchInvitations.userId, me.userId)))
      .for("update");
    if (!row || row.invitation.status !== "invited") throw new Error("Pozvánka už není platná.");
    if (!accept) {
      await tx
        .update(lunchInvitations)
        .set({ status: "declined", respondedAt: new Date() })
        .where(and(eq(lunchInvitations.lunchId, lunchId), eq(lunchInvitations.userId, me.userId)));
      return;
    }
    if (row.lunch.status !== "open") throw new Error("Stůl je už plný nebo uzavřený.");
    await tx
      .update(lunchInvitations)
      .set({ status: "accepted", respondedAt: new Date() })
      .where(and(eq(lunchInvitations.lunchId, lunchId), eq(lunchInvitations.userId, me.userId)));
    await tx.insert(lunchParticipants).values({ lunchId, userId: me.userId }).onConflictDoNothing();
    const [{ count }] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(lunchParticipants)
      .where(eq(lunchParticipants.lunchId, lunchId));
    await tx.update(lunches).set({ status: statusAfterApprove(row.lunch.capacity, count) }).where(eq(lunches.id, lunchId));
  });
  revalidatePath("/");
  revalidatePath(`/obed/${lunchId}`);
}

/** Tlačítko „Mám zájem o členství“. */
export async function registerInterest(form: FormData) {
  const me = await requireProfile();
  const source = String((await cookies()).get(SOURCE_COOKIE)?.value ?? "").slice(0, 60);
  const values = { note: str(form, "note").slice(0, 1000), source };
  await db()
    .insert(membershipInterest)
    .values({ userId: me.userId, ...values })
    .onConflictDoUpdate({ target: membershipInterest.userId, set: values });
  revalidatePath("/clenstvi");
}

/** Stav stolu (proběhl / zrušen) mění kurátor; u dřívějších volně vypsaných obědů hostitel. */
export async function setLunchStatus(lunchId: string, status: "done" | "cancelled") {
  const me = await requireProfile();
  const [lunch] = await db().select().from(lunches).where(eq(lunches.id, lunchId));
  const allowed = lunch && (lunch.kind === "club" ? canCurate(me) : lunch.hostId === me.userId);
  if (!lunch || !allowed || !canSetStatus(lunch, status)) throw new Error("Tuhle změnu stavu obědu teď udělat nejde.");
  await db().update(lunches).set({ status }).where(eq(lunches.id, lunchId));
  revalidatePath(`/obed/${lunchId}`);
  revalidatePath("/kurator");
}

/** Hodnocení po obědě: palec + „snažil se mi něco prodat“. Každé nahlášení prodeje přičte profilu flag. */
export async function submitReviews(lunchId: string, form: FormData) {
  const me = await requireProfile();
  const [lunch] = await db().select().from(lunches).where(eq(lunches.id, lunchId));
  if (!lunch || !isPast(lunch) || !(await isParticipant(lunchId, me.userId))) throw new Error("Tento oběd zatím hodnotit nejde.");

  const others = await db().select().from(lunchParticipants).where(eq(lunchParticipants.lunchId, lunchId));
  for (const { userId } of others) {
    if (userId === me.userId || form.get(`rated-${userId}`) !== "on") continue;
    const thumbs = form.get(`thumbs-${userId}`);
    const triedToSell = form.get(`sell-${userId}`) === "on";
    const inserted = await db()
      .insert(postReviews)
      .values({
        lunchId,
        fromUser: me.userId,
        aboutUser: userId,
        thumbs: thumbs === "up" ? true : thumbs === "down" ? false : null,
        triedToSell,
      })
      .onConflictDoNothing()
      .returning({ id: postReviews.id });
    if (inserted.length && triedToSell) {
      await db()
        .update(profiles)
        .set({ salesFlags: sql`${profiles.salesFlags} + 1` })
        .where(eq(profiles.userId, userId));
    }
  }
  revalidatePath(`/obed/${lunchId}`);
}

export async function report(form: FormData) {
  const me = await requireProfile();
  const aboutUser = str(form, "aboutUser") || null;
  const lunchId = str(form, "lunchId") || null;
  await db().insert(reports).values({ reporterId: me.userId, aboutUser, lunchId, reason: str(form, "reason"), note: str(form, "note") });
  redirect(`/nahlasit/hotovo?zpet=${encodeURIComponent(str(form, "back") || "/")}`);
}

// --- Admin ---

/** Demo provozovatel a demo kurátor jsou veřejní: skutečné (nedemo) účty a jejich data smí jen číst, měnit jen fiktivní. */
async function mayTouch(actorId: string, targetUserId: string | null) {
  if (!(await isDemoUser(actorId))) return true;
  const targetIsDemo = targetUserId ? await isDemoUser(targetUserId) : false;
  return demoAdminMayModerate(targetUserId, targetIsDemo);
}

async function assertDemoAdminMay(actorId: string, targetUserId: string | null) {
  if (!(await mayTouch(actorId, targetUserId))) {
    throw new Error("Demo účet smí upravovat jen ukázková data, skutečné účty jen čte.");
  }
}

export async function setBanned(userId: string, banned: boolean) {
  const admin = await requireAdmin();
  // Demo účtům roli (zablokování) měnit nejde, ať demo zůstane průchozí pro další zájemce.
  if (await isDemoUser(userId)) throw new Error("Demo účet nejde zablokovat.");
  await assertDemoAdminMay(admin.userId, userId);
  // Odblokování zároveň maže štítek prodeje (admin případ vyřešil).
  await db()
    .update(profiles)
    .set(banned ? { banned } : { banned, salesFlags: 0 })
    .where(eq(profiles.userId, userId));
  revalidatePath("/admin");
}

export async function resolveReport(reportId: string) {
  const admin = await requireAdmin();
  const [row] = await db()
    .select({ aboutUser: reports.aboutUser, reporterId: reports.reporterId, hostId: lunches.hostId })
    .from(reports)
    .leftJoin(lunches, eq(lunches.id, reports.lunchId))
    .where(eq(reports.id, reportId));
  if (!row) return;
  // Nahlášení i jeho autor musí být ukázková data (cíl = profil, jinak hostitel nahlášeného obědu).
  await assertDemoAdminMay(admin.userId, row.aboutUser ?? row.hostId);
  await assertDemoAdminMay(admin.userId, row.reporterId);
  await db().update(reports).set({ resolved: true }).where(eq(reports.id, reportId));
  revalidatePath("/admin");
}

// --- Demo ---

/**
 * „Přegenerovat demo data“: smaže demo data a nahraje výchozí sadu znovu (lib/demo-reset.ts), včetně demo účtů.
 * Smí kdokoli přihlášený (demo je veřejné); data skutečných účtů mimo ukázkové stoly a zpětná vazba zůstávají.
 */
export async function regenerateDemo(form: FormData) {
  await requireUser();
  const seedSql = await readFile(join(process.cwd(), "seed.sql"), "utf8");
  const client = await pool().connect();
  try {
    await resetDemoData(client, seedSql, process.env.DEMO_PASSWORD);
  } finally {
    client.release();
  }
  revalidatePath("/", "layout");
  const back = str(form, "back");
  redirect(`${back.startsWith("/") && !back.startsWith("//") ? back.split("?")[0] : "/o-demu"}?demo=obnoveno`);
}
