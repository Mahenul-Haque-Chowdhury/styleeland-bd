-- Additive change for this existing database, which has no migration history.
-- Run once before deploying the accompanying application.
CREATE TABLE IF NOT EXISTS "IncompleteOrder" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "phone" TEXT NOT NULL,
  "name" TEXT NOT NULL DEFAULT '',
  "addr" TEXT NOT NULL DEFAULT '',
  "note" TEXT NOT NULL DEFAULT '',
  "source" TEXT NOT NULL DEFAULT '',
  "items" JSONB NOT NULL DEFAULT '[]',
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "internalNote" TEXT NOT NULL DEFAULT '',
  "revision" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX IF NOT EXISTS "IncompleteOrder_status_createdAt_idx" ON "IncompleteOrder"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "IncompleteOrder_phone_idx" ON "IncompleteOrder"("phone");
-- This app accesses leads through server-side Prisma, never the public Data API.
-- With no browser policies, RLS denies access through Supabase anon/auth roles.
ALTER TABLE "IncompleteOrder" ENABLE ROW LEVEL SECURITY;
-- Existing orders are already known; only orders arriving after activation
-- should light up the new badge. Watermarks are shared by the admin team.
INSERT INTO "SiteSetting" ("key", "value", "updatedAt") VALUES
  ('adminSeen:orders', to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), CURRENT_TIMESTAMP),
  ('adminSeen:failed-orders', to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;
