# Handoff: Phase 4 — COMPLETE (backend)

Phase 4 backend slices are implemented and tested. Default drivers remain **fake** until you paste staging secrets and flip:

- `OTRAGH_SMS_DRIVER=smsir` + `SMSIR_API_KEY` + `SMSIR_OTP_TEMPLATE_ID` (+ optional `SMSIR_OTP_PARAM_NAME`; `SMSIR_LINE_NUMBER` required for invoice/campaign bulk send)
- `OTRAGH_PAYMENT_DRIVER=zarinpal` + `ZARINPAL_MERCHANT_ID` + `ZARINPAL_CALLBACK_URL` (+ `ZARINPAL_SANDBOX=true` for sandbox)

Do not push without owner approval (main → staging deploy).
