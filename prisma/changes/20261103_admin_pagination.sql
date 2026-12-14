-- Supports the stable newest-first ordering used by paginated order lists.
CREATE INDEX IF NOT EXISTS "Order_createdAt_id_idx" ON "Order"("createdAt", "id");
