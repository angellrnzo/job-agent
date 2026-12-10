import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const workModeEnum = pgEnum("work_mode", [
  "remote",
  "hybrid",
  "onsite",
  "any",
  "unknown",
]);

export const jobStatusEnum = pgEnum("job_status", [
  "new",
  "shortlisted",
  "applied",
  "archived",
]);

export const personaEnum = pgEnum("persona", ["angel", "talmai"]);

export const searchProfiles = pgTable("search_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  keywords: text("keywords").array().notNull().default([]),
  locations: text("locations").array().notNull().default([]),
  // Tipos de empleo del perfil — enrutan el match a canales Discord
  // (uno por tipo x persona + canal conjunto). Ver docs/PLAN.md §8.
  jobTypes: text("job_types").array().notNull().default([]),
  workMode: workModeEnum("work_mode").notNull().default("any"),
  isActive: boolean("is_active").notNull().default(true),
  lastRunAt: timestamp("last_run_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const jobs = pgTable("jobs", {
  id: uuid("id").defaultRandom().primaryKey(),
  // SHA-256 de empresa_normalizada + titulo_normalizado + ubicacion.
  // Obligatorio en toda ingesta (deduplicación idempotente).
  fingerprint: varchar("fingerprint", { length: 64 }).notNull().unique(),
  title: varchar("title", { length: 500 }).notNull(),
  company: varchar("company", { length: 300 }).notNull(),
  location: varchar("location", { length: 300 }),
  workMode: workModeEnum("work_mode").notNull().default("unknown"),
  // Tipo/categoría de empleo para enrutar a canales Discord (PLAN.md §8).
  jobType: varchar("job_type", { length: 100 }).notNull().default("general"),
  salaryMin: integer("salary_min"),
  salaryMax: integer("salary_max"),
  salaryCurrency: varchar("salary_currency", { length: 3 }),
  descriptionClean: text("description_clean"),
  applyUrl: text("apply_url"),
  source: varchar("source", { length: 100 }).notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  status: jobStatusEnum("status").notNull().default("new"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  // Soft delete (NORMS §5)
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

// Match por persona — resuelve la nota del PLAN: match_score/agent_notes
// duplicados por persona viven aquí, no en columns dobles de jobs.
export const jobPersonaMatch = pgTable(
  "job_persona_match",
  {
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    persona: personaEnum("persona").notNull(),
    matchScore: integer("match_score"),
    agentNotes: text("agent_notes"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.jobId, t.persona] })],
);

export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;
export type SearchProfile = typeof searchProfiles.$inferSelect;
export type JobPersonaMatch = typeof jobPersonaMatch.$inferSelect;
