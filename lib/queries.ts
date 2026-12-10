import { and, arrayContains, asc, desc, eq, gte, inArray, lt, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  feedback,
  lunchDemands,
  lunchFeedback,
  lunchParticipants,
  lunchRequests,
  lunches,
  postReviews,
  profiles,
  reports,
  type Profile,
} from "@/lib/schema";
import { SALES_FLAG_LIMIT, todayPrague } from "@/lib/rules";

// „RLS“ ze zadání: kontakty a místo obědu vrací jen tyto funkce a jen schváleným účastníkům téhož obědu.

const participantCount = sql<number>`(SELECT count(*)::int FROM lunch_participants p WHERE p.lunch_id = ${lunches.id})`;

/** Veřejná část profilu – bez kontaktů. */
export function publicProfile(p: Profile) {
  return {
    userId: p.userId,
    name: p.name,
    position: p.position,
    company: p.company,
    industry: p.industry,
    bio: p.bio,
    interests: p.interests,
    city: p.city,
    districts: p.districts,
    salesFlags: p.salesFlags,
    banned: p.banned,
  };
}
export type PublicProfile = ReturnType<typeof publicProfile>;

export type FeedFilters = { city?: string; district?: string; date?: string; industry?: string; tag?: string };

/** Feed: otevřené nadcházející obědy; hostitelé se štítkem prodeje nebo zablokovaní se nezobrazují (shadowban). */
export async function feed(f: FeedFilters) {
  const rows = await db()
    .select({ lunch: lunches, host: profiles, participants: participantCount })
    .from(lunches)
    .innerJoin(profiles, eq(profiles.userId, lunches.hostId))
    .where(
      and(
        eq(lunches.status, "open"),
        gte(lunches.date, todayPrague()),
        eq(profiles.banned, false),
        lt(profiles.salesFlags, SALES_FLAG_LIMIT),
        f.city ? eq(lunches.city, f.city) : undefined,
        f.district ? eq(lunches.district, f.district) : undefined,
        f.date ? eq(lunches.date, f.date) : undefined,
        f.industry ? eq(profiles.industry, f.industry) : undefined,
        f.tag ? arrayContains(lunches.tags, [f.tag]) : undefined,
      ),
    )
    .orderBy(asc(lunches.date), asc(lunches.time));
  return rows.map((r) => ({ ...r, lunch: { ...r.lunch, placeText: "" }, host: publicProfile(r.host) }));
}

export async function isParticipant(lunchId: string, userId: string) {
  const [row] = await db()
    .select()
    .from(lunchParticipants)
    .where(and(eq(lunchParticipants.lunchId, lunchId), eq(lunchParticipants.userId, userId)));
  return Boolean(row);
}

/** Účastníci obědu s kontakty – jen pro účastníka téhož obědu. */
export async function participantsWithContacts(lunchId: string, viewerId: string) {
  if (!(await isParticipant(lunchId, viewerId))) return null;
  return db()
    .select({ profile: profiles })
    .from(lunchParticipants)
    .innerJoin(profiles, eq(profiles.userId, lunchParticipants.userId))
    .where(eq(lunchParticipants.lunchId, lunchId))
    .then((rows) => rows.map((r) => r.profile));
}

/** Detail obědu z pohledu přihlášeného uživatele. */
export async function lunchDetail(lunchId: string, viewerId: string) {
  const [row] = await db()
    .select({ lunch: lunches, host: profiles, participants: participantCount })
    .from(lunches)
    .innerJoin(profiles, eq(profiles.userId, lunches.hostId))
    .where(eq(lunches.id, lunchId));
  if (!row) return null;

  const people = await participantsWithContacts(lunchId, viewerId);
  const isHost = row.lunch.hostId === viewerId;
  const requests = isHost
    ? await db()
        .select({ request: lunchRequests, profile: profiles })
        .from(lunchRequests)
        .innerJoin(profiles, eq(profiles.userId, lunchRequests.userId))
        .where(and(eq(lunchRequests.lunchId, lunchId), eq(lunchRequests.status, "pending")))
        .orderBy(asc(lunchRequests.createdAt))
    : [];
  const [myRequest] = await db()
    .select()
    .from(lunchRequests)
    .where(and(eq(lunchRequests.lunchId, lunchId), eq(lunchRequests.userId, viewerId)));
  const myReviews = people
    ? await db()
        .select()
        .from(postReviews)
        .where(and(eq(postReviews.lunchId, lunchId), eq(postReviews.fromUser, viewerId)))
    : [];

  const [survey] = people
    ? await db()
        .select()
        .from(lunchFeedback)
        .where(and(eq(lunchFeedback.lunchId, lunchId), eq(lunchFeedback.userId, viewerId)))
    : [];

  return {
    lunch: people ? row.lunch : { ...row.lunch, placeText: "" },
    surveyAnswered: Boolean(survey),
    host: publicProfile(row.host),
    participantCount: row.participants,
    people,
    isHost,
    requests: requests.map((r) => ({ request: r.request, profile: publicProfile(r.profile) })),
    myRequest: myRequest ?? null,
    reviewedIds: new Set(myReviews.map((r) => r.aboutUser)),
  };
}

/** Moje obědy (jako host i host-ující) a moje čekající žádosti. */
export async function myLunches(userId: string) {
  const mine = await db()
    .select({ lunch: lunches, participants: participantCount })
    .from(lunchParticipants)
    .innerJoin(lunches, eq(lunches.id, lunchParticipants.lunchId))
    .where(eq(lunchParticipants.userId, userId))
    .orderBy(desc(lunches.date), desc(lunches.time));

  const ids = mine.map((m) => m.lunch.id);
  const people = ids.length
    ? await db()
        .select({ lunchId: lunchParticipants.lunchId, profile: profiles })
        .from(lunchParticipants)
        .innerJoin(profiles, eq(profiles.userId, lunchParticipants.userId))
        .where(and(inArray(lunchParticipants.lunchId, ids), ne(lunchParticipants.userId, userId)))
    : [];

  const pending = await db()
    .select({ request: lunchRequests, lunch: lunches })
    .from(lunchRequests)
    .innerJoin(lunches, eq(lunches.id, lunchRequests.lunchId))
    .where(and(eq(lunchRequests.userId, userId), ne(lunchRequests.status, "approved")))
    .orderBy(desc(lunchRequests.createdAt));

  return {
    lunches: mine.map((m) => ({ ...m, people: people.filter((p) => p.lunchId === m.lunch.id).map((p) => p.profile) })),
    pending,
  };
}

/** Kontakty profilu vidí jen ten, kdo s ním sdílí oběd. */
export async function sharesLunch(a: string, b: string) {
  const rows = await db().execute(sql`
    SELECT 1 FROM lunch_participants x JOIN lunch_participants y ON x.lunch_id = y.lunch_id
    WHERE x.user_id = ${a} AND y.user_id = ${b} LIMIT 1`);
  return rows.rows.length > 0;
}

// --- Admin ---

export async function adminOverview() {
  const openReports = await db()
    .select({ report: reports, about: profiles })
    .from(reports)
    .leftJoin(profiles, eq(profiles.userId, reports.aboutUser))
    .where(eq(reports.resolved, false))
    .orderBy(desc(reports.createdAt));
  const reporterIds = [...new Set(openReports.map((r) => r.report.reporterId))];
  const reporters = reporterIds.length
    ? await db().select().from(profiles).where(inArray(profiles.userId, reporterIds))
    : [];

  const flagged = await db()
    .select()
    .from(profiles)
    .where(or(gte(profiles.salesFlags, 1), eq(profiles.banned, true)))
    .orderBy(desc(profiles.salesFlags));

  const all = await db()
    .select({ status: lunches.status, date: lunches.date, capacity: lunches.capacity, participants: participantCount })
    .from(lunches);
  const [{ users }] = await db().select({ users: sql<number>`count(*)::int` }).from(profiles);

  const [survey] = await db()
    .select({
      answers: sql<number>`count(*)::int`,
      again: sql<number>`count(*) FILTER (WHERE ${lunchFeedback.wouldGoAgain})::int`,
      pay: sql<number>`count(*) FILTER (WHERE ${lunchFeedback.wouldPay})::int`,
    })
    .from(lunchFeedback);
  const payAnswers = await db()
    .select({ amount: lunchFeedback.payAmount, note: lunchFeedback.note, name: profiles.name })
    .from(lunchFeedback)
    .leftJoin(profiles, eq(profiles.userId, lunchFeedback.userId))
    .where(or(ne(lunchFeedback.payAmount, ""), ne(lunchFeedback.note, "")))
    .orderBy(desc(lunchFeedback.createdAt))
    .limit(20);
  const demands = await db()
    .select({ demand: lunchDemands, name: profiles.name })
    .from(lunchDemands)
    .leftJoin(profiles, eq(profiles.userId, lunchDemands.userId))
    .orderBy(desc(lunchDemands.createdAt))
    .limit(30);
  const recentFeedback = await db().select().from(feedback).orderBy(desc(feedback.createdAt)).limit(20);

  return {
    survey,
    payAnswers,
    demands,
    recentFeedback,
    reports: openReports.map((r) => ({
      ...r,
      reporter: reporters.find((p) => p.userId === r.report.reporterId)?.name ?? "?",
    })),
    flagged,
    lunches: all,
    users,
  };
}
