import { prisma } from "@/lib/prisma";
import { forwardedFor } from "@/lib/visitorIp";

// Durable, DB-backed rate limiting so limits survive restarts/redeploys and
// stay correct across multiple server instances (an in-memory Map doesn't).
// Uses the existing Postgres connection -- no new infra required.
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const now = new Date();

  try {
    // Prisma's upsert() is check-then-write, not a single atomic statement --
    // under concurrent requests for the same brand-new key (exactly what ad
    // traffic produces, many hits within milliseconds) two requests can both
    // see "no row yet" and both attempt to create it, so the second INSERT
    // collides on the primary key (Postgres error 23505). That was
    // triggering hundreds of failed queries a day, which ate into the
    // connection pool and starved unrelated concurrent lookups (e.g.
    // findProductBySlot for /lp/ pages), showing up as intermittent 404s
    // on ad landing pages that had nothing to do with rate limiting.
    //
    // INSERT ... ON CONFLICT DO UPDATE is a single atomic statement -- no
    // race window, no duplicate-key error, regardless of concurrency.
    const resetAt = new Date(now.getTime() + windowMs);
    const rows = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
      INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
      VALUES (${key}, 1, ${resetAt})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimitBucket"."resetAt" < ${now} THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" < ${now} THEN ${resetAt} ELSE "RateLimitBucket"."resetAt" END
      RETURNING "count", "resetAt"
    `;
    const reset = rows[0];

    if (reset.count > limit) return false;

    // Best-effort cleanup of old buckets so the table doesn't grow forever.
    // Cheap and rare enough (~1% of calls) to not need a cron job.
    if (Math.random() < 0.01) {
      prisma.rateLimitBucket.deleteMany({ where: { resetAt: { lt: now } } }).catch(() => {});
    }

    return true;
  } catch {
    // If the DB hiccups, fail open rather than blocking real traffic.
    return true;
  }
}

export function clientIp(req: Request): string {
  const fwd = forwardedFor(req.headers);
  return fwd?.split(",")[0]?.trim() ?? "unknown";
}
