# Pre-launch operational data reset

Use this **once**, when the store is ready to enter real data. Take a cPanel/database backup first. Verify the admin control on **staging only**; do not run it against production from automation.

After a successful reset, the next **«شماره فاکتور»** is `101` and the next automatic **«کد اشتراک»** is `1001` (numeric only, no `OT-` / `M` prefix). Numbering is app-level (`SequentialIdentifiers`), not MySQL AUTO_INCREMENT.

## Admin UI

Admin → **تنظیمات فروشگاه** → **بازنشانی داده عملیاتی روی سرور**

1. Take a cPanel/database backup.
2. Check **«پشتیبان پایگاه‌داده گرفته شد»**.
3. Type `RESET` or `ریست`.
4. Confirm. The API refuses without the checkbox, the confirmation phrase, admin auth, and an `Idempotency-Key`. A repeated request with the same key returns the first summary and does not wipe again.

## What is removed

Customers (and customer-role users/sessions), orders/invoices, payments, SMS campaigns/messages, coupon **definitions and** redemptions, OTP challenges, idempotency keys, daily inventory rows/movements, register shifts, Z-reports, report exports, customer consents/addresses, menu categories/items/options, and menu images on disk.

SMS operational messages are deleted because they contain customer phones. That is required for a clean customer-facing launch.

The catalog cache (`CatalogCache`) is flushed after the wipe so public `/api/v1/storefront` and admin menu lists do not keep deleted categories or items for the remaining TTL.

The public storefront category pills come from that live catalog. An empty catalog stays empty (only the «همه آیتم‌ها» filter chrome). Hardcoded demo category names are not shown while the API is online.

## What is kept

Admin/staff users, store settings, legal documents, sales channels, notification templates, retention policies, and **audit logs** (login and administrative security records). A new `admin.prelaunch_reset` audit row is appended with delete **counts only** (no phones).

Historical audit rows may still mention deleted test resource IDs. They are retained on purpose.

## Recoverability

There is no in-app undo. Recovery is the cPanel/database backup taken before the checkbox is ticked.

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

## API

`POST /api/v1/admin/operations/prelaunch-reset`

Admin session, `Idempotency-Key`, body `{ "confirmation": "RESET"|"ریست", "backup_acknowledged": true }`.
