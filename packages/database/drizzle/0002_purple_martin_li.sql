CREATE TABLE "password_attempts" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "password_hash" text;--> statement-breakpoint
CREATE INDEX "password_attempts_email_created_at" ON "password_attempts" USING btree ("email","created_at");