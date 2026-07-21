CREATE TABLE "applications" (
	"id" text PRIMARY KEY,
	"department" text NOT NULL,
	"email" text NOT NULL,
	"discord_name" text NOT NULL,
	"ingame_name" text DEFAULT '' NOT NULL,
	"answers" jsonb NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "applications_department_idx" ON "applications" ("department");