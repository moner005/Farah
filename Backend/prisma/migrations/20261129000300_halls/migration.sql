CREATE TYPE "HallStatus" AS ENUM ('DRAFT', 'PUBLISHED');
CREATE TYPE "MealPeriod" AS ENUM ('NONE', 'LUNCH', 'DINNER');
CREATE TYPE "HallServiceType" AS ENUM ('PHOTOGRAPHY', 'DECOR', 'LUNCH', 'DINNER', 'OTHER');

CREATE TABLE "halls" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "owner_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "base_price" INTEGER NOT NULL,
    "contact_phone" TEXT NOT NULL,
    "photo_urls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "status" "HallStatus" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "halls_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "halls_capacity_positive" CHECK ("capacity" > 0),
    CONSTRAINT "halls_base_price_range" CHECK ("base_price" BETWEEN 1 AND 100000000),
    CONSTRAINT "halls_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "halls_owner_id_created_at_idx" ON "halls"("owner_id", "created_at");
CREATE INDEX "halls_status_created_at_idx" ON "halls"("status", "created_at");

CREATE TABLE "hall_event_times" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "hall_id" UUID NOT NULL,
    "time" VARCHAR(5) NOT NULL,
    "meal_period" "MealPeriod" NOT NULL DEFAULT 'NONE',

    CONSTRAINT "hall_event_times_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "hall_event_times_time_format" CHECK ("time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
    CONSTRAINT "hall_event_times_hall_id_fkey" FOREIGN KEY ("hall_id") REFERENCES "halls"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "hall_event_times_hall_id_time_key" ON "hall_event_times"("hall_id", "time");

CREATE TABLE "hall_services" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "hall_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "type" "HallServiceType" NOT NULL,
    "price" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hall_services_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "hall_services_price_range" CHECK ("price" BETWEEN 0 AND 100000000),
    CONSTRAINT "hall_services_hall_id_fkey" FOREIGN KEY ("hall_id") REFERENCES "halls"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "hall_services_hall_id_active_idx" ON "hall_services"("hall_id", "active");

CREATE TABLE "hall_availability" (
    "hall_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "available" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hall_availability_pkey" PRIMARY KEY ("hall_id", "date"),
    CONSTRAINT "hall_availability_hall_id_fkey" FOREIGN KEY ("hall_id") REFERENCES "halls"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
