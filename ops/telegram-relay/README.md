# Otragh Telegram OTP relay (Vercel)

Authenticated forward proxy so Iranian cPanel hosts can reach Telegram Bot API and Gateway via Vercel.

## Endpoints

| Method | Path | Upstream |
|--------|------|----------|
| `POST` | `/v1/telegram/bot/sendMessage` | `api.telegram.org/bot{token}/sendMessage` |
| `POST` | `/v1/telegram/gateway/sendVerificationMessage` | `gatewayapi.telegram.org/sendVerificationMessage` |
| `POST` | `/v1/telegram/gateway/checkSendAbility` | `gatewayapi.telegram.org/checkSendAbility` |

Auth: `Authorization: Bearer <RELAY_SECRET>`.

### Bot body

```json
{ "bot_token": "…", "chat_id": "-100…", "text": "…" }
```

### Gateway body

```json
{ "access_token": "…", "phone_number": "+98…", "code": "123456", "ttl": 120 }
```

(`access_token` is stripped before upstream; remaining fields are forwarded.)

## Deploy

```bash
cd ops/telegram-relay
npx vercel login
npx vercel link   # create/link project
npx vercel env add RELAY_SECRET production
npx vercel --prod
```

Copy the deployment URL (e.g. `https://otragh-telegram-relay.vercel.app`) into staging:

```env
OTRAGH_OTP_TELEGRAM_RELAY_URL=https://otragh-telegram-relay.vercel.app
OTRAGH_OTP_TELEGRAM_RELAY_SECRET=<same as Vercel RELAY_SECRET>
```

Then redeploy the Laravel backend so `config:cache` picks up the new env (empty git commits do not trigger Backend CI).

## Smoke

```bash
curl -sS -X POST "$RELAY_URL/v1/telegram/bot/sendMessage" \
  -H "Authorization: Bearer $RELAY_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"bot_token":"…","chat_id":"-100…","text":"relay smoke"}'
```
