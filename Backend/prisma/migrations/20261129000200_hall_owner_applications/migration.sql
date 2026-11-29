CREATE TYPE "HallOwnerApplicationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TABLE "hall_owner_applications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "applicant_id" UUID NOT NULL,
    "hall_name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "contact_phone" TEXT NOT NULL,
    "status" "HallOwnerApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "reason" TEXT,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hall_owner_applications_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "hall_owner_applications_applicant_id_fkey" FOREIGN KEY ("applicant_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "hall_owner_applications_applicant_id_key" ON "hall_owner_applications"("applicant_id");
