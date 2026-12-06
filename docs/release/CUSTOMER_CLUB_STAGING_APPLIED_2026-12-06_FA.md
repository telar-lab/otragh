# تأیید اعمال بستهٔ باشگاه مشتریان روی Staging — ۲۰۲۶-۱۲-۰۶

این یادداشت، بخش «این بسته روی Staging اعمال نشده است» در `docs/AI_CONTEXT.md` و ردیف‌های «اعمال نشده» در `docs/features/customer-club/REPORT_FA.md` و `docs/release/CUSTOMER_CLUB_STAGING_RELEASE_2026-12-06_FA.md` را supersede می‌کند.

## شواهد (خوانده‌شده از Runtime استیجینگ)

| مورد | مقدار |
|---|---|
| `https://dev.otragh3.ir/release.json` | `source_commit: e344c5c1dd0bf668ac92e7794bcce298f3b00d5d`، `source_ref: develop`، `build_run_id: 47668005154`، `built_at: 2026-12-06T15:38:47Z` |
| SHA شاخهٔ `deploy/staging` | `4ce8b7b1cd1efc6f842da7d0038a730494b43d82` |
| `GET /api/v1/club/config` | HTTP 200؛ مسیرهای `club_*` و جدول‌های migration `2026_12_06_000001` فعال‌اند |
| دارایی SPA | `assets/index-CMQ17tNW.js` شامل فراخوانی‌های `api/v1/club/*` |
| `GET /up` | 200 |

## علت ندیدن تغییر ظاهری

باشگاه طبق طراحی با Feature Flag خاموش منتشر شده است: پاسخ `/api/v1/club/config` مقدار `enabled: false` دارد و صفحهٔ `/club` پیام «باشگاه مشتریان فعلاً فعال نیست» را نشان می‌دهد. این خاموشی عمدی است و نشانهٔ شکست انتشار یا poller نیست.

## اقدام باقی‌مانده (بدون Terminal/SSH)

1. در پنل ادمین استیجینگ، تب «باشگاه مشتریان» را باز کنید و دکمهٔ وضعیت را از «باشگاه خاموش است» به «باشگاه فعال است» تغییر دهید (`club_settings.is_enabled = true`).
2. در همان تب، بخش «کیوآر کدها»، یک کیوآر بسازید؛ لینک `https://dev.otragh3.ir/c/{token}` همان‌جا نمایش داده و قابل دانلود است.
3. پس از آن، QC رفتاری مسیرهای `/c/{token}`، `/club`، `/r/{token}`، دستیار منو و تب ادمین انجام می‌شود.

## مرزها

- Production دست‌نخورده و فریز است؛ هیچ deploy، dispatch، promotion، migration یا تغییر env روی آن انجام نشده است.
- هیچ Secret، OTP، توکن یا دادهٔ خصوصی در این یادداشت ثبت نشده است.
