CREATE TYPE "ReservationStatus" AS ENUM ('CONFIRMED');
CREATE TYPE "ReservationPaymentMethod" AS ENUM ('SHAM_CASH');
CREATE TYPE "ReservationPaymentStatus" AS ENUM ('SUCCEEDED');

CREATE TABLE "hall_reservations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reference" TEXT NOT NULL,
    "hall_id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "hall_name" TEXT NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "event_date" DATE NOT NULL,
    "event_time" VARCHAR(5) NOT NULL,
    "status" "ReservationStatus" NOT NULL DEFAULT 'CONFIRMED',
    "payment_method" "ReservationPaymentMethod" NOT NULL DEFAULT 'SHAM_CASH',
    "base_price" INTEGER NOT NULL,
    "total_price" INTEGER NOT NULL,
    "deposit_amount" INTEGER NOT NULL,
    "remaining_balance" INTEGER NOT NULL,
    "quote_version" VARCHAR(64) NOT NULL,
    "idempotency_key" VARCHAR(128) NOT NULL,
    "request_fingerprint" VARCHAR(64) NOT NULL,
    "paid_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hall_reservations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "hall_reservations_event_time_format" CHECK ("event_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
    CONSTRAINT "hall_reservations_prices_valid" CHECK (
      "base_price" BETWEEN 1 AND 100000000 AND
      "total_price" BETWEEN "base_price" AND 2147483647 AND
      "deposit_amount" = (("total_price"::BIGINT + 4) / 5)::INTEGER AND
      "remaining_balance" = "total_price" - "deposit_amount"
    ),
    CONSTRAINT "hall_reservations_hall_id_fkey" FOREIGN KEY ("hall_id") REFERENCES "halls"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "hall_reservations_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "hall_reservations_reference_key" ON "hall_reservations"("reference");
CREATE UNIQUE INDEX "hall_reservations_hall_id_event_date_key" ON "hall_reservations"("hall_id", "event_date");
CREATE UNIQUE INDEX "hall_reservations_customer_id_idempotency_key_key" ON "hall_reservations"("customer_id", "idempotency_key");
CREATE INDEX "hall_reservations_customer_id_created_at_idx" ON "hall_reservations"("customer_id", "created_at");

CREATE TABLE "reservation_service_snapshots" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reservation_id" UUID NOT NULL,
    "source_service_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "type" "HallServiceType" NOT NULL,
    "price" INTEGER NOT NULL,

    CONSTRAINT "reservation_service_snapshots_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reservation_service_snapshots_price_range" CHECK ("price" BETWEEN 0 AND 100000000),
    CONSTRAINT "reservation_service_snapshots_reservation_id_fkey" FOREIGN KEY ("reservation_id") REFERENCES "hall_reservations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "reservation_snapshots_reservation_service_key" ON "reservation_service_snapshots"("reservation_id", "source_service_id");

CREATE TABLE "reservation_payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reservation_id" UUID NOT NULL,
    "method" "ReservationPaymentMethod" NOT NULL,
    "status" "ReservationPaymentStatus" NOT NULL,
    "amount" INTEGER NOT NULL,
    "paid_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reservation_payments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reservation_payments_amount_positive" CHECK ("amount" > 0),
    CONSTRAINT "reservation_payments_reservation_id_fkey" FOREIGN KEY ("reservation_id") REFERENCES "hall_reservations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "reservation_payments_reservation_id_key" ON "reservation_payments"("reservation_id");
CREATE INDEX "reservation_payments_paid_at_idx" ON "reservation_payments"("paid_at");
