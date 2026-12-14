# Failed Order Tracking

## Activate

Apply the additive database change before deploying this code:

```powershell
npx prisma db execute --file prisma/changes/20261103_failed_order_tracking.sql --schema prisma/schema.prisma
npx prisma generate
```

The SQL creates the new `IncompleteOrder` table, its indexes, and two
notification markers in `SiteSetting`, and enables row-level security on leads.
Server-side Prisma retains access; browser Data API roles have no row policies.
It preserves existing records and can
be run again safely. Existing orders are marked as already known at activation;
subsequent orders generate unread counts. This repository has no Prisma migration
baseline, so this change is supplied as an explicit SQL update.

## Behavior

- Both `/cart` and `/lp/[slot]` save partial checkout details once a valid
  `01XXXXXXXXX` phone number is present, without requiring submission.
- Name, address, customer note, product, size, and quantity are saved when available.
- The same attempt is updated after a 700 ms typing pause, on leaving a field,
  and when the page is hidden or closed. Unchanged snapshots are not resent.
  Unsuccessful saves retry every 15 seconds while the form stays open.
- A random attempt ID in session storage prevents duplicate rows on reloads and
  landing-page variant changes. A new browser session can create a new attempt.
- Cart checkout saves all item rows in one transaction and uses the attempt ID
  to prevent duplicate orders on retries. After a successful save, a background
  task marks the attempt `CONVERTED`. Completed attempts leave the follow-up list.
  Once closed, late autosaves cannot reopen completed or dismissed attempts or
  overwrite newer edits. A failure to update the optional lead table is logged
  and cannot roll back a real sale; that lead may need manual dismissal.
- Tracking is best effort: a disconnected device or browser terminating before
  transmitting cannot be captured. Customers can continue checkout if autosave fails.
- Admins can search phone/name, call the phone link, add follow-up notes, mark an
  attempt contacted, or dismiss it. Data is paginated in batches of 50.
- Saved details and follow-up APIs are protected by the existing admin session.
  The public capture endpoint is rate limited and never returns customer records.
- The forms and privacy policy explain that unfinished checkout details are saved
  to help the customer complete their order.

## Notification counts

The sidebar displays `(1)`, `(5)`, etc. for new orders and incomplete attempts
since the corresponding section was last opened. Read markers persist in the
database and are shared across all admin sessions. Opening a section acknowledges
entries through the server's load timestamp, preserving newer arrivals.

Counts refresh every 60 seconds while the admin tab is visible, when returning to
the tab, and after reading or updating a section. The Orders page has a Refresh
button, and clicking its active sidebar link also refreshes its list.

## Cost

No additional paid service or message provider is introduced. There is one row per
checkout attempt, updated in place, plus existing database reads/writes and server
requests. There is no request for each keystroke. Notification polling adds one API
request per minute per visible admin tab, with three small database reads; opening
sections also updates the read marker. Actual charges depend on traffic, retention,
and the current database/hosting plan. No automatic outbound calls or messages are sent.

## Verification

`tests-qa/failed-orders.spec.ts` includes validation plus API and browser coverage
for partial capture, updates, ordering, conversion, follow-up notes, and badges.
Database tests require `QA_TRACKING_DB=1`, a separately configured local database,
and an app server pointing at that same isolated database. They refuse a remote
database, reset order/draft test data, and must never target a database with real data.
Disable email and Meta CAPI in the isolated app server when running these tests.
