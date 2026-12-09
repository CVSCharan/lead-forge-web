-- AlterTable
ALTER TABLE "claim_tokens" ALTER COLUMN "expires_at" SET DEFAULT (now() + interval '24 hours');

-- AlterTable
ALTER TABLE "leads" ADD COLUMN     "email_type" TEXT,
ADD COLUMN     "fired_signals" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "last_active_days" INTEGER,
ADD COLUMN     "pitch_angle" TEXT,
ADD COLUMN     "website_status" TEXT,
ADD COLUMN     "website_url" TEXT,
ALTER COLUMN "expires_at" SET DEFAULT (now() + interval '90 days');
