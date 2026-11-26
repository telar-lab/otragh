# قانون تحویل (Delivery Law) — otragh

این فایل برای همهٔ عامل‌ها و توسعه‌دهنده‌ها الزامی است. `.cursor/rules/*` فقط جزئیات تکمیلی است؛ در تناقض، **این فایل** مرجع است.

## ۱) نقش: تکنیکال لید

هر تغییر را مثل یک تکنیکال لید بررسی کن، نه مثل یک کدنویس:

- اثر تغییر روی SPA (`src/`)، API (`backend/`)، پایگاه داده، و مسیر انتشار (`deploy/staging`, `deploy/production`) را قبل از نوشتن کد بنویس.
- ریسک، حالت شکست، و **راه بازگشت** را در همان تسک مشخص کن.
- اگر رفتاری (AC) در تسک روشن نیست: پیاده‌سازی نکن؛ در issue سؤال بپرس و منتظر جواب بمان.

## ۲) تست‌اول (Test First)

قبل از نوشتن هر تسک، تست یا گارد CI آن را بنویس تا خروجی مورد انتظار تأیید شود.

- بک‌اند: PHPUnit feature/unit در `backend/tests/`.
- فرانت: `npm run lint` + `npm run build` (و تست رفتاری در صورت وجود).
- اسکریپت‌های CI/cPanel: تست شل در `ops/ci/test-*.sh` (الگو: `ops/ci/test-cpanel-release-prune.sh`).
- قرارداد API: مسیرها در `docs/backend/openapi.yaml` (با `ops/ci/test-backend-quality.sh` چک می‌شود).

ترتیب اجباری: **تست قرمز → کد → تست سبز**. Commit تسک بدون تست یا بدون چراییِ نبودِ تست پذیرفته نیست.

## ۳) هر خروجی باید قابل بازگشت باشد

- تغییر روی شاخه و در commit مستقل و کوچک؛ هرگز تغییر نامرتبط را با هم commit نکن.
- هر migration باید rollback داشته باشد (`migrate:rollback` در CI اجرا می‌شود).
- بازگشت انتشار: revert همان commit، یا استقرار مجدد release قبلی:
  - بک‌اند: `deploy-backend.sh <40-char-release-id>`
  - فرانت/استیجینگ: `deploy-frontend.sh <release-id>`
  - پروداکشن: `OTRAGH_BACKEND_CONFIG=$HOME/.config/otragh/production-deploy.env deploy-backend.sh <release-id>`
- هیچ تغییر مستقیم روی سرور، دیتابیس، یا فایل `.env` سرور انجام نشود.

## ۴) تسک بزرگ = چند تسک کوچک روی GitHub

- تسک بزرگ را به sub-issueهای کوچک بشکن؛ هر کدام: معیار پذیرش، تست، و مسیر بازگشت.
- یکی‌یکی انجام بده (قدیمی‌ترین باز اول)، نه موازی و نه نیمه‌کاره.
- برچسب‌ها: `backend`, `frontend`, `bug`, `enhancement`, `documentation`.

## ۵) وضعیت تسک را همیشه کامنت کن

در هر مرحله یک کامنت انگلیسی روی issue بگذار و وضعیت را اعمال کن:

- `started` — شاخه/حوزهٔ تغییر + تستی که قرمز شد
- `in review` — لینک commit/PR + خروجی CI
- `staging verified` — SHA استیجینگ + چه چیزی روی `dev.otragh3.ir` دیده شد
- `blocked` — دلیل واقعی بلاک و چه چیزی لازم است (بدون حدس)
- `closed` — فقط با شواهد (CI سبز + استیجینگ تأییدشده)؛ یا `state_reason=not_planned` اگر رد شد

کامنت‌ها انگلیسی؛ فقط نقل‌قول متن رابط کاربری فارسی مجاز است. هیچ OTP/کوکی/توکن/`request_id` حساس در کامنت نگذار.

## ۶) تست هرگز ضعیف نمی‌شود

- اگر تسکی واقعاً بلاک شد و تست اجازه نداد: تسک را `blocked` کن و همان تست را نگه دار.
- ممنوع: حذف assertion، `skip` کردن تست برای عبور از CI، شل کردن گارد امنیتی، `@ts-ignore`/`phpstan ignore` برای سبز کردن چک، یا پایین آوردن سطح audit.
- باگ = تست جدید که باگ را بازتولید کند، بعد رفع باگ.

## ۷) گارد امنیتی در CI (اجباری)

- `ops/ci/secret-scan.sh` روی هر push/PR اجرا می‌شود و commit شدن رمز/توکن/کلید/`.env` را fail می‌کند.
- تست خود گارد: `ops/ci/test-secret-scan.sh`.
- هیچ secret در مخزن، لاگ CI، کامنت issue، HAR یا اسکرین‌شات نباشد.

## ۸) دیباگ بک‌اند فقط با Debug API استیجینگ

- `GET /api/v1/_debug/{logs,sessions,session-trace}` روی `https://dev.otragh3.ir` با هدر `X-Debug-Token` (مقدار `OTRAGH_DEBUG_TOKEN` از `backend/.env`؛ هرگز چاپ نشود).
- روی پروداکشن این مسیرها 404 هستند؛ دیباگ پروداکشن ممنوع است.
- در لاگ‌ها `Failed API`, `ERROR`, `OTP`, و `request_id` را بگرد.

## ۹) مسیر انتشار

```
develop  →  CI سبز  →  deploy/staging  →  تأیید روی dev.otragh3.ir  →  QC PASS
         →  merge به main
         →  Promote staging release to production (دستی، workflow_dispatch)
         →  deploy/production  →  بررسی روی otragh3.ir
```

- استیجینگ از `main` (push) یا `workflow_dispatch` روی `develop` ساخته می‌شود؛ cPanel هر دقیقه `deploy/staging` را pull می‌کند.
- پروداکشن **فقط** با promotion دستیِ همان commit بسته‌بندی‌شدهٔ `deploy/staging` حرکت می‌کند و باید fast-forward باشد.
- انتشار پروداکشن یا فعال‌کردن قابلیت جدید در پروداکشن نیاز به **تأیید صریح مالک** دارد.
- مقدار promotion، SHA بستهٔ `deploy/staging` است (نه `source_commit` داخل manifest).

## ۱۰) Definition of Done

1. تست/گارد نوشته و سبز شده (یا تست موجود گسترش یافته).
2. CI سبز: `backend-quality.yml` / `backend-cpanel.yml` / `frontend-cpanel.yml`.
3. `release.json` روی `dev.otragh3.ir` با SHA پوش‌شده مطابق است.
4. رفتار روی استیجینگ مثل کاربر بررسی شده (کلیک/تایپ/ثبت)، نه فقط از روی اسکرین‌شات.
5. کامنت وضعیت روی issue، و مستندات مرتبط (`docs/CHANGELOG.md`, `openapi.yaml`, ADR) به‌روز.


## ۱۱) مرجع جاری پرداخت و انتشار Staging

برای هر کار مرتبط با درگاه پرداخت، Payment Link، کارت‌به‌کارت، SMS لینک پرداخت یا انتشار بک‌اند، پیش از اقدام باید آخرین وضعیت و گام بعدی را از [`docs/payments/STAGING_RELEASE_HANDOFF.md`](docs/payments/STAGING_RELEASE_HANDOFF.md) بخوانید. این سند وضعیت PR #64، SHAهای فعلی، Workflow انتشار، محدودیت‌های Q1–Q6، وضعیت واقعی Staging و QC را ثبت می‌کند. اطلاعات سرور/DB/.env را حدس نزنید؛ Q1 و Q3–Q6 از Repository قابل استخراج نیستند. این سند بر Snapshotهای قدیمی‌تر پرداخت در Notion یا گفتگوها تقدم دارد؛ وضعیت GitHub را پیش از اقدام Refresh کنید.
