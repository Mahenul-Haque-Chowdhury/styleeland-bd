# Admin pagination and color accents

Orders and Customers now return a maximum of 50 records per request. Both APIs
accept `page` and `q`; Orders also accepts `status`. Searches run in the database
before pagination. Invalid or out-of-range page numbers are clamped, including
when deleting the final rows of a page.

Global order/status/returning-customer counts and lifetime customer spend remain
independent of the current page. Returning badges are computed from full order
history. The CSV endpoint `/api/admin/orders/export` exports every matching order
in batches of 500, using the same search and status filters.

The Dashboard fetches aggregate totals, daily chart totals, and six recent orders;
it no longer loads every complete order into application memory.

The shared admin stylesheet supplies restrained section accents, navigation icon
colors, table headers, and focus indicators. Dashboard cards distinguish orders,
revenue, pending orders, and customers. These styles are scoped to the admin shell.

Apply the supporting sort index to the target database before deployment:

```powershell
npx prisma db execute --file prisma/changes/20261103_admin_pagination.sql --schema prisma/schema.prisma
```

The index is additive and safe to apply again. No existing customer or order data
is rewritten. The earlier failed-order tracking database update is still required
if that feature has not yet been activated.

`tests-qa/admin-pagination.spec.ts` verifies API page limits, search, global totals,
returning badges, lifetime spend, CSV batches, page clamping, Dashboard totals, and
desktop/mobile rendering. Integration tests require an explicitly isolated local
database (`QA_TRACKING_DB=1`) and reset order data; never point them at real data.
