import { boolean, date, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Zrcadlí migrations/*.sql – tabulky se zakládají migracemi, ne Drizzlem.

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const personPhotos = pgTable("person_photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  storagePath: text("storage_path").notNull(),
  active: boolean("active").notNull().default(false),
  createdAt: createdAt(),
});

export const garments = pgTable("garments", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  category: text("category").notNull(),
  name: text("name").notNull(),
  note: text("note"),
  storagePath: text("storage_path").notNull(),
  shopUrl: text("shop_url"),
  createdAt: createdAt(),
});

export const tryonJobs = pgTable("tryon_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  personPhotoId: uuid("person_photo_id"),
  garmentId: uuid("garment_id"),
  type: text("type").notNull().default("garment"),
  status: text("status").notNull().default("queued"),
  provider: text("provider").notNull(),
  externalId: text("external_id"),
  resultPath: text("result_path"),
  error: text("error"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const favorites = pgTable(
  "favorites",
  {
    userId: text("user_id").notNull(),
    jobId: uuid("job_id").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.jobId] })],
);

export type TryonJob = typeof tryonJobs.$inferSelect;

/** Spotřebovaná generování za měsíc (month = 1. den měsíce, UTC); nezávisí na mazání zkoušek. */
export const monthlyUsage = pgTable(
  "monthly_usage",
  {
    userId: text("user_id").notNull(),
    month: date("month").notNull(),
    used: integer("used").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.month] })],
);

/** Spuštěná generování za den (Europe/Prague) pro celkový denní strop AI (lib/ai-limit.ts). */
export const aiUsage = pgTable(
  "ai_usage",
  {
    userId: text("user_id").notNull(),
    day: date("day").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

/** Uživatel už dostal ukázkový šatník (lib/demo-data.ts). */
export const demoSeeded = pgTable("demo_seeded", {
  userId: text("user_id").primaryKey(),
  seededAt: timestamp("seeded_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Zpětná vazba z appky (lib/feedback.ts); kopie jde jako issue do soukromého repa. */
export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind").notNull(),
  message: text("message").notNull().default(""),
  author: text("author"),
  referrer: text("referrer"),
  pageUrl: text("page_url"),
  appVersion: text("app_version"),
  userId: text("user_id"),
  userEmail: text("user_email"),
  userRole: text("user_role"),
  userAgent: text("user_agent"),
  viewport: text("viewport"),
  consoleError: text("console_error"),
  jobId: uuid("job_id"),
  photosAttached: boolean("photos_attached").notNull().default(false),
  githubIssueUrl: text("github_issue_url"),
  createdAt: createdAt(),
});

/** Hodnocení výsledku „Vypadá to věrohodně?“ (jedno na zkoušku, jde změnit). */
export const resultRatings = pgTable("result_ratings", {
  jobId: uuid("job_id").primaryKey(),
  userId: text("user_id").notNull(),
  category: text("category").notNull(),
  plausible: boolean("plausible").notNull(),
  reason: text("reason"),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
