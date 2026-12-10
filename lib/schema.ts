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
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type LunchStatus = "open" | "full" | "done" | "cancelled";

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
