import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const applications = pgTable(
  "applications",
  {
    id: text().primaryKey(),
    department: text().notNull(),
    email: text().notNull(),
    discordName: text("discord_name").notNull(),
    ingameName: text("ingame_name").notNull().default(""),
    answers: jsonb().$type<Record<string, string>>().notNull(),
    status: text().notNull().default("pending"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (table) => [index("applications_department_idx").on(table.department)],
);
