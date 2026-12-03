DO $$ BEGIN
 CREATE TYPE "public"."AgreementType" AS ENUM('caregiver_legal', 'caregiver_conduct', 'family_conduct');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "public"."BackgroundCheckStatus" AS ENUM('not_started', 'pending', 'passed', 'failed');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "public"."CaregiverMode" AS ENUM('standard', 'emergency_only');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "public"."EmergencyBookingStatus" AS ENUM('pending_payment', 'requested', 'accepted', 'completed', 'declined', 'expired', 'cancelled', 'payment_failed');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "public"."InterviewStatus" AS ENUM('not_scheduled', 'scheduled', 'passed', 'failed');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "agreement_signatures" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"doc_type" "AgreementType" NOT NULL,
	"doc_version" text NOT NULL,
	"booking_id" integer,
	"signed_name" text NOT NULL,
	"ip" text,
	"user_agent" text,
	"signed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "caregiver_vetting" (
	"id" serial PRIMARY KEY NOT NULL,
	"caregiver_id" integer NOT NULL,
	"background_check_status" "BackgroundCheckStatus" DEFAULT 'not_started' NOT NULL,
	"background_check_submitted_at" timestamp,
	"questionnaire" jsonb,
	"questionnaire_submitted_at" timestamp,
	"interview_status" "InterviewStatus" DEFAULT 'not_scheduled' NOT NULL,
	"interview_scheduled_for" timestamp with time zone,
	"reviewer_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "caregiver_vetting_caregiver_id_unique" UNIQUE("caregiver_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "emergency_bookings" (
	"id" serial PRIMARY KEY NOT NULL,
	"family_user_id" integer NOT NULL,
	"care_request_id" integer,
	"caregiver_id" integer NOT NULL,
	"caregiver_user_id" integer NOT NULL,
	"status" "EmergencyBookingStatus" DEFAULT 'pending_payment' NOT NULL,
	"start_at" timestamp with time zone NOT NULL,
	"end_at" timestamp with time zone NOT NULL,
	"timezone" text DEFAULT 'America/New_York' NOT NULL,
	"address" text NOT NULL,
	"notes" text,
	"family_phone" text NOT NULL,
	"fee_cents" integer NOT NULL,
	"caregiver_payout_cents" integer NOT NULL,
	"stripe_checkout_session_id" text,
	"stripe_payment_intent_id" text,
	"request_expires_at" timestamp with time zone,
	"accepted_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"family_signed_at" timestamp with time zone,
	"caregiver_signed_at" timestamp with time zone,
	"contact_shared_at" timestamp with time zone,
	"completion_prompted_at" timestamp with time zone,
	"family_said_not_done_at" timestamp with time zone,
	"completion_source" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "careGivers" ADD COLUMN "caregiver_mode" "CaregiverMode" DEFAULT 'standard' NOT NULL;--> statement-breakpoint
ALTER TABLE "careGivers" ADD COLUMN "emergency_approved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "careGivers" ADD COLUMN "emergency_available" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "careGivers" ADD COLUMN "emergency_available_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "careGivers" ADD COLUMN "stripe_account_id" text;--> statement-breakpoint
ALTER TABLE "careGivers" ADD COLUMN "payouts_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "agreement_signatures" ADD CONSTRAINT "agreement_signatures_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "caregiver_vetting" ADD CONSTRAINT "caregiver_vetting_caregiver_id_careGivers_id_fk" FOREIGN KEY ("caregiver_id") REFERENCES "public"."careGivers"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "emergency_bookings" ADD CONSTRAINT "emergency_bookings_family_user_id_users_id_fk" FOREIGN KEY ("family_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "emergency_bookings" ADD CONSTRAINT "emergency_bookings_care_request_id_jobListings_id_fk" FOREIGN KEY ("care_request_id") REFERENCES "public"."jobListings"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "emergency_bookings" ADD CONSTRAINT "emergency_bookings_caregiver_id_careGivers_id_fk" FOREIGN KEY ("caregiver_id") REFERENCES "public"."careGivers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "emergency_bookings" ADD CONSTRAINT "emergency_bookings_caregiver_user_id_users_id_fk" FOREIGN KEY ("caregiver_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
