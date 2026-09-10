# Pre-launch operational data reset

Use this **once**, when the store is ready to enter real data. Do **not** run it on staging as part of numbering work.

After a successful reset, the next **«شماره فاکتور»** is `101` and the next automatic **«کد اشتراک»** is `1001` (numeric only, no `OT-` / `M` prefix).

## What is removed

Customers (and customer-role users), orders, payments, SMS campaigns/messages, coupon redemptions, OTP challenges, idempotency keys, audit logs, daily inventory rows/movements, register shifts, Z-reports, report exports, and customer consents.

## What is kept

Menu/catalog, coupon **definitions**, admin/staff users, store settings, legal documents, sales channels.

## Commands

Preview:

```bash
php artisan otragh:reset-operational-data --dry-run
```

Delete (intentional; take a database backup first):

```bash
php artisan otragh:reset-operational-data --force
```

Without `--dry-run` or `--force` the command exits without changing data.
