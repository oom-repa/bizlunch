import { boolean, date, integer, pgTable, primaryKey, text, time, timestamp, uuid } from "drizzle-orm/pg-core";

// Zrcadlí migrations/*.sql – tabulky se zakládají migracemi, ne Drizzlem.

export const profiles = pgTable("profiles", {
  userId: text("user_id").primaryKey(),
  name: text("name").notNull(),
  position: text("position").notNull(),
  company: text("company").notNull(),
  industry: text("industry").notNull(),
  bio: text("bio").notNull().default(""),
  interests: text("interests").array().notNull().default([]),
  city: text("city").notNull(),
  districts: text("districts").array().notNull().default([]),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull(),
  rulesAcceptedAt: timestamp("rules_accepted_at", { withTimezone: true }).notNull().defaultNow(),
  salesFlags: integer("sales_flags").notNull().default(0),
  banned: boolean("banned").notNull().default(false),
  isAdmin: boolean("is_admin").notNull().default(false),
  isCurator: boolean("is_curator").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type LunchStatus = "open" | "full" | "done" | "cancelled";
/** open = dřívější volně vypsaný oběd, club = stůl sestavený kurátorem. */
export type LunchKind = "open" | "club";

export const lunches = pgTable("lunches", {
  id: uuid("id").primaryKey().defaultRandom(),
  hostId: text("host_id").notNull(),
  date: date("date").notNull(),
  time: time("time").notNull(),
  city: text("city").notNull(),
  district: text("district").notNull(),
  placeText: text("place_text").notNull().default(""),
  capacity: integer("capacity").notNull(),
  tags: text("tags").array().notNull().default([]),
  note: text("note").notNull().default(""),
  status: text("status").$type<LunchStatus>().notNull().default("open"),
  kind: text("kind").$type<LunchKind>().notNull().default("open"),
  topic: text("topic").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ApplicationStatus = "pending" | "approved" | "rejected";

export const clubApplications = pgTable("club_applications", {
  userId: text("user_id").primaryKey(),
  about: text("about").notNull().default(""),
  work: text("work").notNull().default(""),
  wantToMeet: text("want_to_meet").notNull().default(""),
  topic: text("topic").notNull().default(""),
  status: text("status").$type<ApplicationStatus>().notNull().default("pending"),
  decidedBy: text("decided_by"),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type InvitationStatus = "invited" | "accepted" | "declined";

export const lunchInvitations = pgTable(
  "lunch_invitations",
  {
    lunchId: uuid("lunch_id").notNull(),
    userId: text("user_id").notNull(),
    status: text("status").$type<InvitationStatus>().notNull().default("invited"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.lunchId, t.userId] })],
);

export const membershipInterest = pgTable("membership_interest", {
  userId: text("user_id").primaryKey(),
  note: text("note").notNull().default(""),
  source: text("source").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const lunchRequests = pgTable("lunch_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  lunchId: uuid("lunch_id").notNull(),
  userId: text("user_id").notNull(),
  message: text("message").notNull().default(""),
  status: text("status").$type<"pending" | "approved" | "rejected">().notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const lunchParticipants = pgTable(
  "lunch_participants",
  {
    lunchId: uuid("lunch_id").notNull(),
    userId: text("user_id").notNull(),
  },
  (t) => [primaryKey({ columns: [t.lunchId, t.userId] })],
);

export const postReviews = pgTable("post_reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  lunchId: uuid("lunch_id").notNull(),
  fromUser: text("from_user").notNull(),
  aboutUser: text("about_user").notNull(),
  thumbs: boolean("thumbs"),
  triedToSell: boolean("tried_to_sell").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  reporterId: text("reporter_id").notNull(),
  aboutUser: text("about_user"),
  lunchId: uuid("lunch_id"),
  reason: text("reason").notNull(),
  note: text("note").notNull().default(""),
  resolved: boolean("resolved").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type FeedbackKind = "bug" | "idea" | "impression" | "answer";

export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind").$type<FeedbackKind>().notNull(),
  message: text("message").notNull().default(""),
  who: text("who").notNull().default(""),
  source: text("source").notNull().default(""),
  pageUrl: text("page_url").notNull().default(""),
  appVersion: text("app_version").notNull().default(""),
  userId: text("user_id"),
  userEmail: text("user_email").notNull().default(""),
  role: text("role").notNull().default(""),
  userAgent: text("user_agent").notNull().default(""),
  viewport: text("viewport").notNull().default(""),
  lastError: text("last_error").notNull().default(""),
  githubIssueUrl: text("github_issue_url").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const lunchFeedback = pgTable(
  "lunch_feedback",
  {
    lunchId: uuid("lunch_id").notNull(),
    userId: text("user_id").notNull(),
    wouldGoAgain: boolean("would_go_again"),
    wouldPay: boolean("would_pay"),
    payAmount: text("pay_amount").notNull().default(""),
    note: text("note").notNull().default(""),
    source: text("source").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.lunchId, t.userId] })],
);

export const lunchDemands = pgTable("lunch_demands", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  city: text("city").notNull().default(""),
  district: text("district").notNull().default(""),
  whenText: text("when_text").notNull().default(""),
  note: text("note").notNull().default(""),
  source: text("source").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Profile = typeof profiles.$inferSelect;
export type Lunch = typeof lunches.$inferSelect;
export type ClubApplication = typeof clubApplications.$inferSelect;
