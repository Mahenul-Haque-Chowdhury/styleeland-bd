# Production checkout review, 2026-11-03

## Changes made after review

- Carts now submit once, rather than once per item. All item records are saved in
  one transaction and consume one rate-limit budget, avoiding the five-request
  limit partway through a larger cart.
- Reference allocation is serialized with a transaction-scoped PostgreSQL
  advisory lock and uses the highest numeric reference. Checkout attempt IDs
  produce stable order IDs, making concurrent retries idempotent.
- Products, sizes, availability, and prices are checked against the catalog.
  A stale quoted price is rejected with instructions rather than silently charging
  a different amount. Stored product names and prices come from the database.
- Pixel exceptions, malformed attribution cookies, and missing `randomUUID`
  support cannot prevent an order. Secure UUID generation falls back to
  `getRandomValues`; capture is skipped if neither API is available.
- Optional incomplete-order completion runs after the sale commits. A failure
  in lead tracking cannot roll back the sale. Email and Meta jobs are independent
  background tasks. A failed completion update is logged and can leave a lead
  in the follow-up list until manually dismissed.
- Browser Purchase and CAPI use the same full-cart value, quantity, and primary
  reference. Order lookup still requires the matching reference and phone.
- Form validation matches the server's minimum name/address lengths, and server
  errors are shown to the customer.

## Database rollout

The incomplete-order SQL and notification markers must exist before deploying
lead tracking. Enable RLS on `IncompleteOrder` without browser access policies;
this application uses server-side Prisma, not the public Supabase Data API.

The independent pagination index is also provided:

```sql
CREATE INDEX IF NOT EXISTS "Order_createdAt_id_idx"
  ON "Order"("createdAt", "id");
```

No real orders were created or changed during the production review. Database
checks used read-only transactions. Public-site browser checks blocked writes.
Regression tests used a disposable local PostgreSQL-compatible database, with
email and Meta transmission disabled.

## Verification and limits

Coverage includes 50-row paging, lifetime totals, cross-page returning badges,
CSV batches, six-line checkout, invalid/stock-unavailable lines, concurrent
retries, lead-table failure, malformed ad cookies, throwing Pixel code, and UUID
fallback. Production pages and product-to-cart navigation were checked without
submitting a live order.

An order-count decrease alone does not identify a cause. Compare completed Dhaka
days, and correlate traffic, ad delivery/spend, conversion rate, server errors,
and cancellation rates before attributing a decline to the site or Pixel. Local
GA credentials could not authenticate during this review; live GA/Meta account
health and deployment logs were not verified. Code changes must still be
reviewed and deployed before they affect the live site.
