import { and, asc, desc, eq, gte, inArray, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  clubApplications,
  feedback,
  lunchDemands,
  lunchFeedback,
  lunchInvitations,
  lunchParticipants,
  lunches,
  membershipInterest,
  postReviews,
  profiles,
  reports,
  type Profile,
} from "@/lib/schema";
import { canInvite, todayPrague } from "@/lib/rules";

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

export async function isParticipant(lunchId: string, userId: string) {
  const [row] = await db()
    .select()
    .from(lunchParticipants)
    .where(and(eq(lunchParticipants.lunchId, lunchId), eq(lunchParticipants.userId, userId)));
  return Boolean(row);
}

/** Účastníci obědu s kontakty – jen pro účastníka téhož obědu (a kurátora, který stůl skládá). */
export async function participantsWithContacts(lunchId: string, viewerId: string, curator = false) {
  if (!curator && !(await isParticipant(lunchId, viewerId))) return null;
  return db()
    .select({ profile: profiles })
    .from(lunchParticipants)
    .innerJoin(profiles, eq(profiles.userId, lunchParticipants.userId))
    .where(eq(lunchParticipants.lunchId, lunchId))
    .then((rows) => rows.map((r) => r.profile));
}

/** Detail stolu z pohledu přihlášeného uživatele (`curator` = kurátor nebo provozovatel). */
export async function lunchDetail(lunchId: string, viewerId: string, curator = false) {
  const [row] = await db()
    .select({ lunch: lunches, host: profiles, participants: participantCount })
    .from(lunches)
    .innerJoin(profiles, eq(profiles.userId, lunches.hostId))
    .where(eq(lunches.id, lunchId));
  if (!row) return null;

  const people = await participantsWithContacts(lunchId, viewerId, curator);
  const isParticipantMe = !!people?.some((p) => p.userId === viewerId);
  const [myInvitation] = await db()
    .select()
    .from(lunchInvitations)
    .where(and(eq(lunchInvitations.lunchId, lunchId), eq(lunchInvitations.userId, viewerId)));
  const myReviews = isParticipantMe
    ? await db()
        .select()
        .from(postReviews)
        .where(and(eq(postReviews.lunchId, lunchId), eq(postReviews.fromUser, viewerId)))
    : [];

  const [survey] = isParticipantMe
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
    isParticipant: isParticipantMe,
    myInvitation: myInvitation ?? null,
    reviewedIds: new Set(myReviews.map((r) => r.aboutUser)),
  };
}

/** Moje stoly (kde jsem účastník). */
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

  return {
    lunches: mine.map((m) => ({ ...m, people: people.filter((p) => p.lunchId === m.lunch.id).map((p) => p.profile) })),
  };
}

/** Kontakty profilu vidí jen ten, kdo s ním sdílí oběd. */
export async function sharesLunch(a: string, b: string) {
  const rows = await db().execute(sql`
    SELECT 1 FROM lunch_participants x JOIN lunch_participants y ON x.lunch_id = y.lunch_id
    WHERE x.user_id = ${a} AND y.user_id = ${b} LIMIT 1`);
  return rows.rows.length > 0;
}

// --- Klub ---

const inviteeProfile = { userId: profiles.userId, name: profiles.name, position: profiles.position, company: profiles.company };

/** Úvod člena: čekající pozvánky na nadcházející stoly a potvrzené nadcházející stoly. */
export async function clubHome(userId: string) {
  const rows = await db()
    .select({ invitation: lunchInvitations, lunch: lunches, participants: participantCount })
    .from(lunchInvitations)
    .innerJoin(lunches, eq(lunches.id, lunchInvitations.lunchId))
    .where(
      and(
        eq(lunchInvitations.userId, userId),
        ne(lunchInvitations.status, "declined"),
        gte(lunches.date, todayPrague()),
        inArray(lunches.status, ["open", "full"]),
      ),
    )
    .orderBy(asc(lunches.date), asc(lunches.time));
  return {
    invitations: rows.filter((r) => r.invitation.status === "invited").map((r) => ({ ...r, lunch: { ...r.lunch, placeText: "" } })),
    upcoming: rows.filter((r) => r.invitation.status === "accepted"),
  };
}

/** Pro kurátora: přihlášky ke schválení, členové k pozvání a stoly s pozvánkami. */
export async function curatorOverview() {
  const applications = await db()
    .select({ application: clubApplications, profile: profiles })
    .from(clubApplications)
    .innerJoin(profiles, eq(profiles.userId, clubApplications.userId))
    .orderBy(desc(clubApplications.createdAt));

  const tables = await db()
    .select({ lunch: lunches, participants: participantCount })
    .from(lunches)
    .where(and(eq(lunches.kind, "club"), ne(lunches.status, "cancelled")))
    .orderBy(desc(lunches.date), desc(lunches.time))
    .limit(30);
  const ids = tables.map((t) => t.lunch.id);
  const invitations = ids.length
    ? await db()
        .select({ invitation: lunchInvitations, profile: inviteeProfile })
        .from(lunchInvitations)
        .innerJoin(profiles, eq(profiles.userId, lunchInvitations.userId))
        .where(inArray(lunchInvitations.lunchId, ids))
        .orderBy(asc(profiles.name))
    : [];

  const approved = applications.filter((a) => a.application.status === "approved");
  return {
    pending: applications.filter((a) => a.application.status === "pending"),
    rejected: applications.filter((a) => a.application.status === "rejected"),
    members: approved.filter((a) => canInvite(a.profile)),
    blocked: approved.filter((a) => !canInvite(a.profile)),
    tables: tables.map((t) => ({ ...t, invitations: invitations.filter((i) => i.invitation.lunchId === t.lunch.id) })),
  };
}

/** Má uživatel zájem o členství (tlačítko na stránce Členství)? */
export async function hasMembershipInterest(userId: string) {
  const [row] = await db().select().from(membershipInterest).where(eq(membershipInterest.userId, userId));
  return Boolean(row);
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

  const [club] = await db()
    .select({
      pending: sql<number>`count(*) FILTER (WHERE ${clubApplications.status} = 'pending')::int`,
      members: sql<number>`count(*) FILTER (WHERE ${clubApplications.status} = 'approved')::int`,
    })
    .from(clubApplications);
  const invitationStatuses = await db().select({ status: lunchInvitations.status }).from(lunchInvitations);
  const [{ interest }] = await db().select({ interest: sql<number>`count(*)::int` }).from(membershipInterest);

  return {
    club: { ...club, interest, invitationStatuses: invitationStatuses.map((i) => i.status) },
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
