CREATE TABLE "free_workflow_usage" (
	"user_id" text PRIMARY KEY NOT NULL,
	"run_count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
