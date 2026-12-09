-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('admin', 'demo');

-- CreateTable
CREATE TABLE "user_profiles" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'demo',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "canonical_entities" (
    "id" UUID NOT NULL,
    "display_name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "primary_ig_handle" TEXT,
    "primary_yt_channel_id" TEXT,
    "primary_email" TEXT,
    "primary_whatsapp" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "canonical_entities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scrape_runs" (
    "id" UUID NOT NULL,
    "niche_id" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "platforms" JSONB NOT NULL DEFAULT '{}',
    "keywords" JSONB NOT NULL DEFAULT '[]',
    "leads_found" INTEGER NOT NULL DEFAULT 0,
    "reachable_count" INTEGER NOT NULL DEFAULT 0,
    "quota_used" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'completed',
    "actor_role" "UserRole" NOT NULL DEFAULT 'admin',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scrape_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" UUID NOT NULL,
    "canonical_entity_id" UUID,
    "run_id" UUID,
    "slug" TEXT NOT NULL,
    "niche_id" TEXT NOT NULL,
    "niche_profile_version" TEXT NOT NULL,
    "source_platform" TEXT NOT NULL,
    "source_query" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "youtube_channel_id" TEXT,
    "youtube_subscribers" INTEGER,
    "instagram_handle" TEXT,
    "instagram_followers" INTEGER,
    "email" TEXT,
    "whatsapp" TEXT,
    "external_links" JSONB NOT NULL DEFAULT '[]',
    "has_custom_website" BOOLEAN NOT NULL DEFAULT false,
    "qualification_score" INTEGER NOT NULL DEFAULT 0,
    "raw_payload" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'not_converted',
    "follow_up_date" DATE,
    "notes" TEXT,
    "client_details" JSONB NOT NULL DEFAULT '{}',
    "expires_at" TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '90 days'),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_activity_log" (
    "id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "actor_role" "UserRole" NOT NULL DEFAULT 'admin',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_activity_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "possible_duplicates" (
    "id" UUID NOT NULL,
    "lead_a_id" UUID NOT NULL,
    "lead_b_id" UUID NOT NULL,
    "token_sort_ratio" DECIMAL(5,2) NOT NULL,
    "resolution" TEXT NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "possible_duplicates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "brand_kits" (
    "lead_slug" TEXT NOT NULL,
    "brand_name" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "vibe_theme" TEXT NOT NULL,
    "accent_override" TEXT,
    "about_copy" TEXT NOT NULL,
    "offerings" JSONB NOT NULL DEFAULT '[]',
    "featured_youtube_ids" JSONB NOT NULL DEFAULT '[]',
    "spotify_url" TEXT,
    "booking_email" TEXT,
    "whatsapp_url" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "brand_kits_pkey" PRIMARY KEY ("lead_slug")
);

-- CreateTable
CREATE TABLE "claim_tokens" (
    "id" UUID NOT NULL,
    "lead_slug" TEXT NOT NULL,
    "token_sha256" TEXT NOT NULL,
    "sent_to_email" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours'),
    "used_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "claim_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "booking_submissions" (
    "id" UUID NOT NULL,
    "submission_id" UUID NOT NULL,
    "lead_slug" TEXT NOT NULL,
    "inquirer_name" TEXT NOT NULL,
    "inquirer_contact" TEXT NOT NULL,
    "event_details" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "booking_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "query_cache" (
    "cache_key" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "response_summary" JSONB NOT NULL DEFAULT '{}',
    "fetched_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ttl_hours" INTEGER NOT NULL DEFAULT 168,

    CONSTRAINT "query_cache_pkey" PRIMARY KEY ("cache_key")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_email_key" ON "user_profiles"("email");

-- CreateIndex
CREATE UNIQUE INDEX "leads_slug_key" ON "leads"("slug");

-- CreateIndex
CREATE INDEX "leads_niche_id_status_idx" ON "leads"("niche_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "possible_duplicates_lead_a_id_lead_b_id_key" ON "possible_duplicates"("lead_a_id", "lead_b_id");

-- CreateIndex
CREATE UNIQUE INDEX "claim_tokens_token_sha256_key" ON "claim_tokens"("token_sha256");

-- CreateIndex
CREATE UNIQUE INDEX "booking_submissions_submission_id_key" ON "booking_submissions"("submission_id");

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_canonical_entity_id_fkey" FOREIGN KEY ("canonical_entity_id") REFERENCES "canonical_entities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_activity_log" ADD CONSTRAINT "lead_activity_log_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "brand_kits" ADD CONSTRAINT "brand_kits_lead_slug_fkey" FOREIGN KEY ("lead_slug") REFERENCES "leads"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claim_tokens" ADD CONSTRAINT "claim_tokens_lead_slug_fkey" FOREIGN KEY ("lead_slug") REFERENCES "leads"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_submissions" ADD CONSTRAINT "booking_submissions_lead_slug_fkey" FOREIGN KEY ("lead_slug") REFERENCES "leads"("slug") ON DELETE CASCADE ON UPDATE CASCADE;
