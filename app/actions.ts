"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireProfile } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { demoAdminMayModerate } from "@/lib/demo-account";
import { isDemoUser } from "@/lib/demo-data";
import { isParticipant } from "@/lib/queries";
import { canSetStatus, isPast, mergeTags, statusAfterApprove } from "@/lib/rules";
import { lunchParticipants, lunchRequests, lunches, postReviews, profiles, reports } from "@/lib/schema";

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

export async function createLunch(form: FormData) {
  const me = await requireProfile();
  const id = await db().transaction(async (tx) => {
    const [lunch] = await tx
      .insert(lunches)
      .values({
        hostId: me.userId,
        date: str(form, "date"),
        time: str(form, "time"),
        city: str(form, "city"),
        district: str(form, "district"),
        placeText: str(form, "placeText"),
        capacity: Number(form.get("capacity")),
        tags: mergeTags(form.getAll("tags").map(String), str(form, "customTags")),
        note: str(form, "note"),
      })
      .returning({ id: lunches.id });
    await tx.insert(lunchParticipants).values({ lunchId: lunch.id, userId: me.userId });
    return lunch.id;
  });
  redirect(`/obed/${id}`);
}

export async function requestJoin(lunchId: string, form: FormData) {
  const me = await requireProfile();
  const [lunch] = await db().select().from(lunches).where(eq(lunches.id, lunchId));
  if (!lunch || lunch.status !== "open" || lunch.hostId === me.userId) throw new Error("K tomuto obědu se přidat nejde.");
  await db()
    .insert(lunchRequests)
    .values({ lunchId, userId: me.userId, message: str(form, "message") })
    .onConflictDoNothing();
  revalidatePath(`/obed/${lunchId}`);
}

/** Hostitel schválí / odmítne žádost; schválením se z žadatele stane účastník. */
export async function decideRequest(requestId: string, approve: boolean) {
  const me = await requireProfile();
  const lunchId = await db().transaction(async (tx) => {
    const [row] = await tx
      .select({ request: lunchRequests, lunch: lunches })
      .from(lunchRequests)
      .innerJoin(lunches, eq(lunches.id, lunchRequests.lunchId))
      .where(eq(lunchRequests.id, requestId))
      .for("update");
    if (!row || row.lunch.hostId !== me.userId || row.request.status !== "pending") throw new Error("Žádost nelze vyřídit.");

    if (!approve) {
      await tx.update(lunchRequests).set({ status: "rejected" }).where(eq(lunchRequests.id, requestId));
      return row.lunch.id;
    }
    if (row.lunch.status !== "open") throw new Error("Oběd je už plný.");
    await tx.update(lunchRequests).set({ status: "approved" }).where(eq(lunchRequests.id, requestId));
    await tx.insert(lunchParticipants).values({ lunchId: row.lunch.id, userId: row.request.userId });
    const [{ count }] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(lunchParticipants)
      .where(eq(lunchParticipants.lunchId, row.lunch.id));
    await tx.update(lunches).set({ status: statusAfterApprove(row.lunch.capacity, count) }).where(eq(lunches.id, row.lunch.id));
    return row.lunch.id;
  });
  revalidatePath(`/obed/${lunchId}`);
}

export async function setLunchStatus(lunchId: string, status: "done" | "cancelled") {
  const me = await requireProfile();
  const [lunch] = await db().select().from(lunches).where(and(eq(lunches.id, lunchId), eq(lunches.hostId, me.userId)));
  if (!lunch || !canSetStatus(lunch, status)) throw new Error("Tuhle změnu stavu obědu teď udělat nejde.");
  await db()
    .update(lunches)
    .set({ status })
    .where(and(eq(lunches.id, lunchId), eq(lunches.hostId, me.userId)));
  revalidatePath(`/obed/${lunchId}`);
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

/** Demo provozovatel je veřejný: skutečné (nedemo) účty a jejich data smí jen číst, moderovat jen fiktivní. */
async function assertDemoAdminMay(adminId: string, targetUserId: string | null) {
  if (!(await isDemoUser(adminId))) return;
  const targetIsDemo = targetUserId ? await isDemoUser(targetUserId) : false;
  if (!demoAdminMayModerate(targetUserId, targetIsDemo)) {
    throw new Error("Demo provozovatel smí upravovat jen ukázková data, skutečné účty jen čte.");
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
