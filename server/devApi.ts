import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  getDevDb,
  MEDIA_DIR,
  saveDevDb,
  type DevCustomer,
  type DevDatabase,
  type DevGatewayTransaction,
  type DevMenuItem,
  type DevOrder,
  type DevPayment,
  type DevPaymentAttempt,
  type DevPaymentLink,
  type DevSession,
} from './devStore';

const SESSION_COOKIE_NAME = 'otragh_dev_session';
const XSRF_COOKIE_NAME = 'XSRF-TOKEN';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const QUOTE_TTL_MS = 15 * 60 * 1000;
const OTP_TTL_MS = 2 * 60 * 1000;

interface AuthedRequest extends Request {
  devSession?: DevSession;
}

function normalizeDigits(raw: unknown): string {
  return String(raw ?? '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .trim();
}

function normalizeIranPhone(raw: unknown): string | null {
  const digits = normalizeDigits(raw).replace(/\D/g, '');
  if (/^09\d{9}$/.test(digits)) return digits;
  if (/^9\d{9}$/.test(digits)) return `0${digits}`;
  if (/^989\d{9}$/.test(digits)) return `0${digits.slice(2)}`;
  if (/^00989\d{9}$/.test(digits)) return `0${digits.slice(4)}`;
  return null;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function isHttpsRequest(req: Request): boolean {
  const xfProto = String(req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim().toLowerCase();
  const origin = String(req.headers.origin ?? '').toLowerCase();
  const referer = String(req.headers.referer ?? '').toLowerCase();
  return req.secure || xfProto === 'https' || origin.startsWith('https://') || referer.startsWith('https://');
}

function buildCookieString(
  name: string,
  value: string,
  options: { httpOnly?: boolean; maxAgeSeconds?: number; secure?: boolean },
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    options.secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (options.httpOnly) parts.push('HttpOnly');
  if (options.secure) {
    parts.push('Secure');
    parts.push('Partitioned');
  }
  if (typeof options.maxAgeSeconds === 'number') {
    parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAgeSeconds))}`);
  }
  return parts.join('; ');
}

function appendSetCookie(res: Response, cookieStr: string): void {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', [cookieStr]);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookieStr]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookieStr]);
  }
}

function sendError(
  res: Response,
  status: number,
  message: string,
  code = 'HTTP_ERROR',
  errors?: Record<string, string[]>,
): void {
  res.status(status).json({
    success: false,
    message,
    code,
    ...(errors ? { errors } : {}),
  });
}

function sendSuccess<T>(
  res: Response,
  data: T,
  meta?: Record<string, unknown>,
  status = 200,
): void {
  res.status(status).json({
    success: true,
    data,
    ...(meta ? { meta } : {}),
  });
}

function parseVersionCheck(expected: number | undefined, provided: unknown): boolean {
  if (provided === undefined || provided === null || provided === '') return true;
  const num = Number(provided);
  return !Number.isFinite(num) || num === (expected ?? 1);
}

function formatCustomerPayload(db: DevDatabase, c: DevCustomer) {
  const addresses = db.addresses
    .filter((a) => a.customer_id === c.id)
    .sort((a, b) => Number(b.is_default) - Number(a.is_default));
  return {
    id: c.id,
    user_id: c.user_id,
    name: c.name,
    phone: c.phone,
    membership_code: c.membership_code,
    customer_code: c.customer_code,
    customer_code_is_manual: c.customer_code_is_manual,
    birth_date: c.birth_date,
    gender: c.gender,
    notes: c.notes,
    customer_source: c.customer_source,
    source: c.customer_source,
    is_snappfood: c.customer_source === 'snappfood',
    created_by_admin: c.created_by_admin,
    is_claimed: Boolean(c.claimed_at),
    claimed_at: c.claimed_at,
    total_orders: c.total_orders,
    total_spent: c.total_spent,
    archived_at: c.archived_at,
    version: c.version,
    created_at: c.created_at,
    addresses,
  };
}

function formatMenuItemPayload(db: DevDatabase, item: DevMenuItem) {
  const media = item.media_id ? db.media.find((m) => m.id === item.media_id) ?? null : null;
  return {
    id: item.id,
    category_id: item.category_id,
    name: item.name,
    slug: item.slug,
    description: item.description,
    price: item.price,
    unit: item.unit,
    sales_unit: item.sales_unit,
    is_available: item.is_available,
    is_sellable_today: item.is_sellable_today,
    tracks_daily_stock: item.tracks_daily_stock,
    available_quantity: item.available_quantity,
    version: item.version,
    media: media
      ? {
          id: media.id,
          url: media.url,
          alt_text: media.alt_text,
          file_name: media.file_name,
          mime_type: media.mime_type,
          size_bytes: media.size_bytes,
        }
      : null,
  };
}

function hashPaymentToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function generatePaymentToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

function getRequestOrigin(req: Request): string {
  const xfProto = String(req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim();
  const proto = xfProto || req.protocol || 'http';
  const host = String(req.headers['x-forwarded-host'] ?? req.headers.host ?? 'localhost:3000').split(',')[0].trim();
  return `${proto}://${host}`;
}

function sanitizeSameOriginReturnUrl(rawUrl: unknown, origin: string, fallbackPath: string): string {
  if (typeof rawUrl === 'string' && rawUrl.trim()) {
    try {
      const parsed = new URL(rawUrl.trim(), origin);
      if (parsed.origin === origin) {
        return parsed.toString();
      }
    } catch {
      // ignore invalid URL
    }
  }
  return new URL(fallbackPath, origin).toString();
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function derivePaymentLinkStatus(
  link: DevPaymentLink,
  order: DevOrder,
): DevPaymentLink['status'] {
  if (order.payment_status === 'paid') return 'paid';
  if (order.status === 'cancelled' || order.status === 'voided') return 'cancelled';
  if (link.status === 'disabled' || link.disabled_at !== null) return 'disabled';
  if (order.total_amount !== link.invoice_amount_snapshot) return 'amount_changed';
  const expMs = Date.parse(link.expires_at);
  if (Number.isFinite(expMs) && expMs <= Date.now()) return 'expired';
  return 'active';
}

function deriveOrderPaymentMetrics(db: DevDatabase, order: DevOrder) {
  const orderPayments = db.payments
    .filter((p) => p.order_id === order.id)
    .sort((a, b) => b.id - a.id);
  const orderAttempts = db.payment_attempts
    .filter((a) => a.order_id === order.id)
    .sort((a, b) => b.id - a.id);
  const paidPaymentsSum = orderPayments
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + p.amount, 0);
  const paidAmount =
    order.payment_status === 'paid'
      ? Math.max(order.total_amount, paidPaymentsSum)
      : paidPaymentsSum;
  const remainingAmount = Math.max(0, order.total_amount - paidAmount);
  const linksCount = db.payment_links.filter((l) => l.order_id === order.id).length;

  return {
    paid_amount: paidAmount,
    remaining_amount: remainingAmount,
    payment_links_count: linksCount,
    latest_payment: orderPayments[0] ?? null,
    attempts: orderAttempts,
  };
}

function formatAdminPaymentLinkPayload(
  db: DevDatabase,
  link: DevPaymentLink,
  order: DevOrder,
  origin: string,
) {
  const derivedStatus = derivePaymentLinkStatus(link, order);
  const metrics = deriveOrderPaymentMetrics(db, order);
  const linkAttempts = db.payment_attempts
    .filter((a) => a.payment_link_id === link.id)
    .sort((a, b) => b.id - a.id);
  const linkPayments = db.payments
    .filter((p) => p.payment_link_id === link.id)
    .sort((a, b) => b.id - a.id);

  let effectivePaymentStatus: DevOrder['payment_status'] = order.payment_status;
  if (order.payment_status === 'paid') {
    effectivePaymentStatus = 'paid';
  } else if (linkPayments[0]) {
    effectivePaymentStatus = linkPayments[0].status;
  }

  return {
    id: link.id,
    order_id: link.order_id,
    order_number: order.order_number,
    token_preview: link.token_preview,
    url: link.dev_token ? `${origin}/pay/${encodeURIComponent(link.dev_token)}` : null,
    status: derivedStatus,
    payment_status: effectivePaymentStatus,
    invoice_total: order.total_amount,
    paid_amount: metrics.paid_amount,
    payable_amount:
      derivedStatus === 'amount_changed' ? metrics.remaining_amount : link.payable_amount,
    invoice_amount_snapshot: link.invoice_amount_snapshot,
    currency: 'IRT' as const,
    note: link.note,
    expires_at: link.expires_at,
    created_at: link.created_at,
    updated_at: link.updated_at,
    disabled_at: link.disabled_at,
    disabled_reason: link.disabled_reason,
    sms_sent_at: link.sms_sent_at,
    sms_count: link.sms_count,
    attempts_count: linkAttempts.length,
    last_attempt: linkAttempts[0] ?? null,
    attempts: linkAttempts,
  };
}

function formatPublicPaymentLinkPayload(db: DevDatabase, link: DevPaymentLink, order: DevOrder) {
  const linkStatus = derivePaymentLinkStatus(link, order);
  const metrics = deriveOrderPaymentMetrics(db, order);
  const linkPayments = db.payments
    .filter((p) => p.payment_link_id === link.id)
    .sort((a, b) => b.id - a.id);
  const latestPayment = linkPayments[0] ?? metrics.latest_payment ?? null;
  const amountChanged = linkStatus === 'amount_changed';

  let paymentStatus = order.payment_status;
  if (order.payment_status !== 'paid' && latestPayment) {
    paymentStatus = latestPayment.status;
  }

  return {
    token_preview: link.token_preview,
    business_name: db.settings.store_name || 'مرغ بریان اتراق ساری',
    business_phone: db.settings.phone || null,
    order_id: order.id,
    order_number: order.order_number,
    invoice_number: order.order_number,
    items: order.items.map((it) => ({
      name: it.name,
      quantity: it.quantity,
      unit: it.unit,
      unit_price: it.unit_price,
      line_subtotal: it.line_subtotal,
    })),
    subtotal: order.subtotal,
    discount_amount: order.discount_amount,
    tax_amount: order.tax_amount,
    delivery_fee: order.delivery_fee,
    total_amount: order.total_amount,
    paid_amount: metrics.paid_amount,
    payable_amount: metrics.remaining_amount,
    currency: 'IRT' as const,
    order_status: order.status,
    link_status: linkStatus,
    payment_status: paymentStatus,
    amount_changed: amountChanged,
    note: link.note,
    expires_at: link.expires_at,
    created_at: link.created_at,
    latest_payment: latestPayment
      ? {
          id: latestPayment.id,
          status: latestPayment.status,
          track_id: latestPayment.track_id,
          ref_number: latestPayment.ref_number,
          card_number: latestPayment.card_number,
          message: latestPayment.message,
          verified_at: latestPayment.verified_at,
          created_at: latestPayment.created_at,
        }
      : null,
  };
}

function createGatewayTransactionSession(
  db: DevDatabase,
  options: {
    order: DevOrder;
    link: DevPaymentLink | null;
    payableAmountToman: number;
    returnUrl: string;
    origin: string;
  },
) {
  const nowIso = new Date().toISOString();
  const paymentId = db.counters.nextPaymentId++;
  const attemptId = db.counters.nextPaymentAttemptId++;
  const trackId = String(100000000 + attemptId * 7919);
  const amountRial = Math.round(options.payableAmountToman * 10);

  const payment: DevPayment = {
    id: paymentId,
    order_id: options.order.id,
    payment_link_id: options.link ? options.link.id : null,
    amount: options.payableAmountToman,
    currency: 'IRT',
    gateway: 'zibal',
    status: 'pending',
    track_id: trackId,
    ref_number: null,
    card_number: null,
    message: 'هدایت به درگاه زیبال انجام شد؛ در انتظار تایید تراکنش.',
    verified_at: null,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const attempt: DevPaymentAttempt = {
    id: attemptId,
    payment_id: paymentId,
    order_id: options.order.id,
    payment_link_id: options.link ? options.link.id : null,
    gateway: 'zibal',
    status: 'redirected',
    amount: options.payableAmountToman,
    currency: 'IRT',
    track_id: trackId,
    ref_number: null,
    card_number: null,
    gateway_status: null,
    result_code: 100,
    message: 'تراکنش در درگاه زیبال آغاز شد.',
    created_at: nowIso,
    verified_at: null,
  };

  const gatewayTx: DevGatewayTransaction = {
    track_id: trackId,
    payment_id: paymentId,
    attempt_id: attemptId,
    order_id: options.order.id,
    payment_link_id: options.link ? options.link.id : null,
    amount_toman: options.payableAmountToman,
    amount_rial: amountRial,
    return_url: options.returnUrl,
    outcome: 'initiated',
    gateway_status: null,
    result_code: 100,
    ref_number: null,
    card_number: null,
    verified: false,
    created_at: nowIso,
    completed_at: null,
  };

  db.payments.push(payment);
  db.payment_attempts.push(attempt);
  db.gateway_transactions[trackId] = gatewayTx;
  options.order.payment_status = 'pending';

  const redirectUrl = `${options.origin}/dev-zibal/start/${encodeURIComponent(trackId)}`;

  return {
    payment,
    attempt,
    gatewayTx,
    responsePayload: {
      payment: {
        id: payment.id,
        order_id: options.order.id,
        status: payment.status,
        amount: payment.amount,
      },
      next_action: {
        type: 'redirect',
        redirect_url: redirectUrl,
        authority: trackId,
      },
      attempt,
    },
  };
}

function applyDevZibalOutcome(
  db: DevDatabase,
  trackId: string,
  outcomeInput: string,
): {
  ok: boolean;
  alreadyPaid?: boolean;
  error?: string;
  redirectParams?: { success: string; status: string };
  tx?: DevGatewayTransaction;
  payment?: DevPayment;
  order?: DevOrder;
} {
  const tx = db.gateway_transactions[trackId];
  if (!tx) {
    return { ok: false, error: 'تراکنش درگاه یافت نشد.' };
  }
  const order = db.orders.find((o) => o.id === tx.order_id);
  const payment = db.payments.find((p) => p.id === tx.payment_id);
  const attempt = db.payment_attempts.find((a) => a.id === tx.attempt_id);
  if (!order || !payment || !attempt) {
    return { ok: false, error: 'سفارش یا رکورد پرداخت مرتبط یافت نشد.' };
  }

  const nowIso = new Date().toISOString();
  const normalizedOutcome =
    outcomeInput === 'success' ||
    outcomeInput === 'failed' ||
    outcomeInput === 'cancelled' ||
    outcomeInput === 'pending' ||
    outcomeInput === 'unknown' ||
    outcomeInput === 'duplicate_success'
      ? outcomeInput
      : 'failed';

  // Strict server-side idempotency & concurrent collision guard
  if (order.payment_status === 'paid') {
    if (payment.status === 'paid') {
      tx.verified = true;
      saveDevDb(db);
      return {
        ok: true,
        alreadyPaid: true,
        tx,
        payment,
        order,
        redirectParams: { success: '1', status: '2' },
      };
    }

    // Concurrent second transaction arrived after invoice was already settled by another trackId
    tx.outcome = 'failed';
    tx.verified = false;
    tx.gateway_status = -9;
    tx.result_code = 201;
    tx.completed_at = nowIso;

    payment.status = 'failed';
    payment.message = 'این فاکتور پیش‌تر با تراکنش دیگری تسویه شده است؛ برای پیشگیری از پرداخت مضاعف ثبت نشد.';
    payment.updated_at = nowIso;

    attempt.status = 'failed';
    attempt.gateway_status = -9;
    attempt.result_code = 201;
    attempt.message = payment.message;

    order.status_history.push({
      from_status: order.status,
      to_status: order.status,
      reason: `جلوگیری از پرداخت همزمان تکراری (trackId: ${trackId})`,
      actor_user_id: null,
      meta: { payment_id: payment.id, track_id: trackId, collision: true },
      created_at: nowIso,
    });

    saveDevDb(db);
    return {
      ok: true,
      alreadyPaid: true,
      tx,
      payment,
      order,
      redirectParams: { success: '0', status: '-1' },
    };
  }

  if (normalizedOutcome === 'success' || normalizedOutcome === 'duplicate_success') {
    const refNumber = tx.ref_number || String(91000000 + payment.id * 13);
    const cardNumber = tx.card_number || '6037-99**-****-1234';

    tx.outcome = 'success';
    tx.verified = true;
    tx.gateway_status = 1;
    tx.result_code = 100;
    tx.ref_number = refNumber;
    tx.card_number = cardNumber;
    tx.completed_at = nowIso;

    payment.status = 'paid';
    payment.ref_number = refNumber;
    payment.card_number = cardNumber;
    payment.message = 'پرداخت آنلاین با موفقیت در درگاه زیبال تأیید شد.';
    payment.verified_at = nowIso;
    payment.updated_at = nowIso;

    attempt.status = 'paid';
    attempt.gateway_status = 1;
    attempt.result_code = 100;
    attempt.ref_number = refNumber;
    attempt.card_number = cardNumber;
    attempt.message = payment.message;
    attempt.verified_at = nowIso;

    order.payment_method = 'online';
    order.payment_status = 'paid';
    order.invoice_editable = false;
    order.version += 1;
    order.status_history.push({
      from_status: order.status,
      to_status: order.status,
      reason: `پرداخت آنلاین موفق از طریق زیبال (کد پیگیری ${refNumber})`,
      actor_user_id: null,
      meta: {
        payment_id: payment.id,
        track_id: trackId,
        ref_number: refNumber,
        amount_rial: tx.amount_rial,
      },
      created_at: nowIso,
    });

    if (tx.payment_link_id) {
      const link = db.payment_links.find((l) => l.id === tx.payment_link_id);
      if (link) {
        link.status = 'paid';
        link.updated_at = nowIso;
      }
    }

    saveDevDb(db);
    return {
      ok: true,
      tx,
      payment,
      order,
      redirectParams: { success: '1', status: '2' },
    };
  }

  if (normalizedOutcome === 'cancelled') {
    tx.outcome = 'cancelled';
    tx.verified = false;
    tx.gateway_status = 3;
    tx.result_code = 202;
    tx.completed_at = nowIso;

    payment.status = 'cancelled';
    payment.message = 'کاربر در صفحه درگاه از ادامه پرداخت انصراف داد.';
    payment.updated_at = nowIso;

    attempt.status = 'cancelled';
    attempt.gateway_status = 3;
    attempt.result_code = 202;
    attempt.message = payment.message;

    order.payment_status = 'cancelled';
    saveDevDb(db);
    return {
      ok: true,
      tx,
      payment,
      order,
      redirectParams: { success: '0', status: '3' },
    };
  }

  if (normalizedOutcome === 'pending') {
    tx.outcome = 'pending';
    tx.verified = false;
    tx.gateway_status = 1;
    tx.result_code = 102;
    tx.completed_at = nowIso;

    payment.status = 'pending';
    payment.message = 'تراکنش در انتظار تأیید نهایی با شبکه شاپرک است.';
    payment.updated_at = nowIso;

    attempt.status = 'pending';
    attempt.gateway_status = 1;
    attempt.result_code = 102;
    attempt.message = payment.message;

    order.payment_status = 'pending';
    saveDevDb(db);
    // Deliberately sends success=1 in callback URL to prove Frontend NEVER trusts URL params alone
    return {
      ok: true,
      tx,
      payment,
      order,
      redirectParams: { success: '1', status: '1' },
    };
  }

  if (normalizedOutcome === 'unknown') {
    tx.outcome = 'unknown';
    tx.verified = false;
    tx.gateway_status = null;
    tx.result_code = null;
    tx.completed_at = nowIso;

    payment.status = 'unknown';
    payment.message = 'پاسخ استعلام نهایی از درگاه دریافت نشد (Timeout). لطفاً مجدداً بررسی کنید.';
    payment.updated_at = nowIso;

    attempt.status = 'unknown';
    attempt.gateway_status = null;
    attempt.result_code = null;
    attempt.message = payment.message;

    order.payment_status = 'unknown';
    saveDevDb(db);
    return {
      ok: true,
      tx,
      payment,
      order,
      redirectParams: { success: '0', status: '-2' },
    };
  }

  // Default: failed
  tx.outcome = 'failed';
  tx.verified = false;
  tx.gateway_status = -1;
  tx.result_code = 201;
  tx.completed_at = nowIso;

  payment.status = 'failed';
  payment.message = 'تراکنش بانکی ناموفق بود (خطای شبیه‌سازی‌شده درگاه).';
  payment.updated_at = nowIso;

  attempt.status = 'failed';
  attempt.gateway_status = -1;
  attempt.result_code = 201;
  attempt.message = payment.message;

  order.payment_status = 'failed';
  saveDevDb(db);
  return {
    ok: true,
    tx,
    payment,
    order,
    redirectParams: { success: '0', status: '-1' },
  };
}

function formatAdminOrder(db: DevDatabase, o: DevOrder) {
  const cust = db.customers.find((c) => c.id === o.customer_id);
  const metrics = deriveOrderPaymentMetrics(db, o);
  return {
    id: o.id,
    order_number: o.order_number,
    status: o.status,
    order_type: o.order_type,
    payment_method: o.payment_method,
    payment_status: o.payment_status,
    paid_amount: metrics.paid_amount,
    remaining_amount: metrics.remaining_amount,
    payment_links_count: metrics.payment_links_count,
    invoice_editable: o.invoice_editable,
    subtotal: o.subtotal,
    discount_amount: o.discount_amount,
    tax_amount: o.tax_amount,
    delivery_fee: o.delivery_fee,
    total_amount: o.total_amount,
    customer_id: o.customer_id,
    customer: cust ? { id: cust.id, name: cust.name, phone: cust.phone } : undefined,
    customer_name: cust?.name ?? null,
    customer_phone: cust?.phone ?? null,
    notes: o.notes,
    delivery_address: o.delivery_address,
    is_snappfood: o.is_snappfood,
    items: o.items,
    status_history: o.status_history,
    rating: o.rating,
    feedback_comment: o.feedback_comment,
    invoice_sms_status: o.invoice_sms_status,
    invoice_sms_sent_at: o.invoice_sms_sent_at,
    invoice_sms_count: o.invoice_sms_count,
    version: o.version,
    created_at: o.created_at,
  };
}

function recalcCustomerTotals(db: DevDatabase, customerId: number): void {
  const cust = db.customers.find((c) => c.id === customerId);
  if (!cust) return;
  const activeOrders = db.orders.filter(
    (o) => o.customer_id === customerId && o.status !== 'cancelled' && o.status !== 'voided',
  );
  cust.total_orders = activeOrders.length;
  cust.total_spent = activeOrders.reduce((sum, o) => sum + o.total_amount, 0);
}

function parseMultipartSingleFile(
  rawBody: Buffer,
  contentType: string,
): { file?: { buffer: Buffer; filename: string; mimeType: string }; fields: Record<string, string> } {
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (!boundaryMatch) {
    return { fields: {} };
  }
  const boundary = boundaryMatch[1] || boundaryMatch[2];
  const boundaryBuf = Buffer.from(`--${boundary}`);
  const fields: Record<string, string> = {};
  let uploadedFile: { buffer: Buffer; filename: string; mimeType: string } | undefined;

  let offset = rawBody.indexOf(boundaryBuf);
  while (offset !== -1) {
    const start = offset + boundaryBuf.length;
    if (rawBody.slice(start, start + 2).equals(Buffer.from('--'))) break;
    const partStart = rawBody[start] === 13 && rawBody[start + 1] === 10 ? start + 2 : start;
    const nextBoundary = rawBody.indexOf(boundaryBuf, partStart);
    if (nextBoundary === -1) break;

    // Trim trailing CRLF before boundary
    let partEnd = nextBoundary;
    if (rawBody[partEnd - 2] === 13 && rawBody[partEnd - 1] === 10) {
      partEnd -= 2;
    }

    const part = rawBody.slice(partStart, partEnd);
    const headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));
    if (headerEnd !== -1) {
      const headerStr = part.slice(0, headerEnd).toString('utf8');
      const content = part.slice(headerEnd + 4);
      const nameMatch = headerStr.match(/name="([^"]+)"/i);
      const filenameMatch = headerStr.match(/filename="([^"]*)"/i);
      const typeMatch = headerStr.match(/Content-Type:\s*([^\r\n]+)/i);

      if (filenameMatch && filenameMatch[1]) {
        uploadedFile = {
          buffer: content,
          filename: path.basename(filenameMatch[1]),
          mimeType: (typeMatch?.[1] ?? 'application/octet-stream').trim(),
        };
      } else if (nameMatch) {
        fields[nameMatch[1]] = content.toString('utf8').trim();
      }
    }

    offset = nextBoundary;
  }

  return { file: uploadedFile, fields };
}

function getActiveSession(req: Request, db: DevDatabase): DevSession | null {
  const cookies = parseCookies(req.headers.cookie);
  const sid = cookies[SESSION_COOKIE_NAME];
  if (!sid) return null;
  const session = db.sessions[sid];
  if (!session) return null;
  if (session.expires_at <= Date.now()) {
    delete db.sessions[sid];
    saveDevDb(db);
    return null;
  }
  return session;
}

function requireCsrf(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[XSRF_COOKIE_NAME];
  if (!cookieToken) {
    // Allow non-browser API scripts if no XSRF cookie was requested, OR enforce if browser cookie exists
    next();
    return;
  }
  const headerToken = String(req.headers['x-xsrf-token'] ?? '');
  let decodedHeader = headerToken;
  try {
    decodedHeader = decodeURIComponent(headerToken);
  } catch {
    decodedHeader = headerToken;
  }
  if (!headerToken || (headerToken !== cookieToken && decodedHeader !== cookieToken)) {
    sendError(res, 419, 'توکن امنیتی CSRF نامعتبر یا منقضی است.', 'CSRF_MISMATCH');
    return;
  }
  next();
}

function requireAuth(role?: 'admin' | 'customer') {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const db = getDevDb();
    const session = getActiveSession(req, db);
    if (!session) {
      sendError(res, 401, 'احراز هویت الزامی است.', 'UNAUTHENTICATED');
      return;
    }
    if (role && session.role !== role) {
      sendError(res, 403, 'دسترسی غیرمجاز است.', 'FORBIDDEN');
      return;
    }
    req.devSession = session;
    next();
  };
}

function parseDashboardRange(rangeParam: string | undefined): { from: Date | null; to: Date } {
  const to = new Date();
  if (rangeParam === 'today') {
    const from = new Date(to);
    from.setHours(0, 0, 0, 0);
    return { from, to };
  }
  if (rangeParam === '7d') {
    return { from: new Date(to.getTime() - 7 * 24 * 60 * 60 * 1000), to };
  }
  if (rangeParam === '30d') {
    return { from: new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000), to };
  }
  return { from: null, to };
}

export function createDevApiRouter(): express.Router {
  const router = express.Router();

  // CSRF Cookie endpoint (Sanctum contract)
  router.get('/sanctum/csrf-cookie', (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[XSRF_COOKIE_NAME] || crypto.randomBytes(24).toString('hex');
    appendSetCookie(
      res,
      buildCookieString(XSRF_COOKIE_NAME, token, {
        httpOnly: false,
        maxAgeSeconds: 24 * 60 * 60,
        secure: isHttpsRequest(req),
      }),
    );
    res.status(204).end();
  });

  // Media upload uses raw multipart body BEFORE json middleware
  router.post(
    '/api/v1/admin/media',
    requireCsrf,
    requireAuth('admin'),
    express.raw({ type: 'multipart/form-data', limit: '8mb' }),
    (req, res) => {
      const contentType = String(req.headers['content-type'] ?? '');
      if (!Buffer.isBuffer(req.body)) {
        sendError(res, 422, 'فایل تصویر ارسال نشده است.', 'VALIDATION_ERROR');
        return;
      }

      const { file, fields } = parseMultipartSingleFile(req.body, contentType);
      if (!file || file.buffer.length === 0) {
        sendError(res, 422, 'فایل تصویر معتبر نیست.', 'VALIDATION_ERROR');
        return;
      }

      const db = getDevDb();
      const mediaId = db.counters.nextMediaId++;
      const safeExt = path.extname(file.filename).replace(/[^a-zA-Z0-9.]/g, '') || '.jpg';
      const storedFileName = `media-${mediaId}-${Date.now()}${safeExt}`;
      const diskPath = path.join(MEDIA_DIR, storedFileName);
      fs.writeFileSync(diskPath, file.buffer);

      const record = {
        id: mediaId,
        url: `/dev-media/${storedFileName}`,
        alt_text: fields.alt_text || null,
        file_name: file.filename,
        mime_type: file.mimeType,
        size_bytes: file.buffer.length,
        created_at: new Date().toISOString(),
      };
      db.media.push(record);
      saveDevDb(db);
      sendSuccess(res, record, undefined, 201);
    },
  );

  router.use('/api', express.json({ limit: '4mb' }));
  router.use('/api', requireCsrf);

  // --- Auth & Session ---
  router.post('/api/v1/auth/admin/login', (req, res) => {
    const db = getDevDb();
    const envUsername = (process.env.DEV_ADMIN_USERNAME ?? '').trim();
    const envPassword = (process.env.DEV_ADMIN_PASSWORD ?? '').trim();
    const fallbackPhone = '09117400281';
    const storePhoneNormalized = normalizeIranPhone(db.settings.phone);
    const expectedUsername = envUsername || fallbackPhone;

    const inputUsername = normalizeDigits(req.body?.username).trim();
    const rawPassword = String(req.body?.password ?? '').trim();
    const normalizedInputPassword = normalizeDigits(rawPassword);

    let passwordMatches = false;
    if (envPassword) {
      const normalizedEnvPassword = normalizeDigits(envPassword);
      passwordMatches =
        rawPassword === envPassword ||
        (/^\d+$/.test(normalizedEnvPassword) && normalizedInputPassword === normalizedEnvPassword);
    } else {
      const storePhoneRaw = String(db.settings.phone ?? '').trim();
      const storePhoneDigits = normalizeDigits(storePhoneRaw).replace(/\D/g, '');
      passwordMatches =
        normalizedInputPassword === fallbackPhone ||
        (Boolean(storePhoneRaw) && rawPassword === storePhoneRaw) ||
        (Boolean(storePhoneDigits) && normalizedInputPassword === storePhoneDigits);
    }

    const normalizedInputPhone = normalizeIranPhone(inputUsername);
    const normalizedExpectedPhone = normalizeIranPhone(expectedUsername);
    const lowerInput = inputUsername.toLowerCase();
    const isAdminAlias = lowerInput === 'admin' || inputUsername === 'ادمین';
    const expectedIsStandardAdmin =
      expectedUsername.toLowerCase() === 'admin' ||
      expectedUsername === 'ادمین' ||
      expectedUsername === fallbackPhone ||
      normalizedExpectedPhone === fallbackPhone ||
      (storePhoneNormalized !== null && normalizedExpectedPhone === storePhoneNormalized);

    const usernameMatches =
      inputUsername === expectedUsername ||
      lowerInput === expectedUsername.toLowerCase() ||
      (normalizedInputPhone !== null && normalizedInputPhone === normalizedExpectedPhone) ||
      (!envUsername &&
        (isAdminAlias ||
          normalizedInputPhone === fallbackPhone ||
          (storePhoneNormalized !== null && normalizedInputPhone === storePhoneNormalized))) ||
      (isAdminAlias && expectedIsStandardAdmin);

    if (!usernameMatches || !passwordMatches) {
      console.warn(
        `[otragh-dev] Admin login rejected (usernameMatch=${usernameMatches}, passwordMatch=${passwordMatches}, envUserSet=${Boolean(envUsername)}, envPassSet=${Boolean(envPassword)})`,
      );
      sendError(res, 401, 'نام کاربری یا رمز عبور مدیریت نادرست است.', 'INVALID_CREDENTIALS');
      return;
    }

    const sid = crypto.randomBytes(24).toString('hex');
    const session: DevSession = {
      id: sid,
      role: 'admin',
      user_id: 1,
      customer_id: null,
      username: expectedUsername,
      name: 'مدیر فروشگاه اتراق',
      phone: db.settings.phone || null,
      expires_at: Date.now() + SESSION_TTL_MS,
    };
    db.sessions[sid] = session;
    saveDevDb(db);

    appendSetCookie(
      res,
      buildCookieString(SESSION_COOKIE_NAME, sid, {
        httpOnly: true,
        maxAgeSeconds: Math.floor(SESSION_TTL_MS / 1000),
        secure: isHttpsRequest(req),
      }),
    );

    sendSuccess(res, {
      user: {
        id: session.user_id,
        name: session.name,
        username: session.username,
        phone: session.phone,
        role: 'admin',
      },
      role: 'admin',
    });
  });

  router.post('/api/v1/auth/logout', (req, res) => {
    const db = getDevDb();
    const cookies = parseCookies(req.headers.cookie);
    const sid = cookies[SESSION_COOKIE_NAME];
    if (sid && db.sessions[sid]) {
      delete db.sessions[sid];
      saveDevDb(db);
    }
    appendSetCookie(
      res,
      buildCookieString(SESSION_COOKIE_NAME, '', {
        httpOnly: true,
        maxAgeSeconds: 0,
        secure: isHttpsRequest(req),
      }),
    );
    sendSuccess(res, null);
  });

  router.get('/api/v1/me', (req, res) => {
    const db = getDevDb();
    const session = getActiveSession(req, db);
    if (!session) {
      sendError(res, 401, 'نشست فعال یافت نشد.', 'UNAUTHENTICATED');
      return;
    }
    const cust =
      session.role === 'customer' && session.customer_id
        ? db.customers.find((c) => c.id === session.customer_id) ?? null
        : null;
    sendSuccess(res, {
      user: {
        id: session.user_id,
        name: cust?.name ?? session.name,
        phone: cust?.phone ?? session.phone,
        username: session.username,
        role: session.role,
        ...(cust ? { customer: formatCustomerPayload(db, cust) } : {}),
      },
      role: session.role,
      ...(cust ? { customer: formatCustomerPayload(db, cust) } : {}),
    });
  });

  // Customer OTP auth (local dev simulated SMS challenge)
  router.post('/api/v1/auth/customer/otp/request', (req, res) => {
    const phone = normalizeIranPhone(req.body?.phone);
    const purpose = String(req.body?.purpose ?? 'login') as 'login' | 'register' | 'change_phone';
    if (!phone) {
      sendError(res, 422, 'شماره همراه نامعتبر است.', 'VALIDATION_ERROR');
      return;
    }

    const db = getDevDb();
    const existingCustomer = db.customers.find((c) => !c.archived_at && c.phone === phone);
    if (purpose === 'register' && existingCustomer) {
      sendError(res, 409, 'مشتری با این شماره قبلاً ثبت شده است.', 'PHONE_EXISTS');
      return;
    }

    const challengeId = `otp-${crypto.randomUUID()}`;
    const code = '123456';
    const expiresAt = Date.now() + OTP_TTL_MS;
    const resendAt = Date.now() + 60 * 1000;
    db.otp_challenges[challengeId] = {
      id: challengeId,
      phone,
      purpose,
      code,
      expires_at: expiresAt,
      resend_at: resendAt,
    };
    saveDevDb(db);

    console.info(`[dev-otp] phone=${phone} purpose=${purpose} challenge_id=${challengeId} code=${code}`);

    sendSuccess(res, {
      accepted: true,
      challenge_id: challengeId,
      expires_at: new Date(expiresAt).toISOString(),
      resend_at: new Date(resendAt).toISOString(),
      destination: phone,
    });
  });

  router.post('/api/v1/auth/customer/otp/verify', (req, res) => {
    const challengeId = String(req.body?.challenge_id ?? '');
    const code = normalizeDigits(req.body?.code).replace(/\D/g, '');
    const db = getDevDb();
    const challenge = db.otp_challenges[challengeId];

    if (!challenge || challenge.expires_at < Date.now() || challenge.code !== code) {
      sendError(res, 422, 'کد تأیید نامعتبر یا منقضی است.', 'INVALID_OTP');
      return;
    }

    delete db.otp_challenges[challengeId];

    let cust = db.customers.find((c) => !c.archived_at && c.phone === challenge.phone);
    if (!cust) {
      const custId = db.counters.nextCustomerId++;
      const nextCode = String(db.counters.nextCustomerCode++);
      const userId = db.counters.nextUserId++;
      const nowIso = new Date().toISOString();
      const name = String(req.body?.name ?? '').trim() || `مشتری ${nextCode}`;
      const addrLine = String(req.body?.address ?? '').trim();

      cust = {
        id: custId,
        user_id: userId,
        name,
        phone: challenge.phone,
        membership_code: nextCode,
        customer_code: nextCode,
        customer_code_is_manual: false,
        birth_date: null,
        gender: null,
        notes: null,
        customer_source: 'direct',
        created_by_admin: false,
        claimed_at: nowIso,
        total_orders: 0,
        total_spent: 0,
        archived_at: null,
        version: 1,
        created_at: nowIso,
      };
      db.customers.push(cust);

      if (addrLine) {
        db.addresses.push({
          id: db.counters.nextAddressId++,
          customer_id: custId,
          label: 'منزل',
          recipient_name: name,
          recipient_phone: challenge.phone,
          address_line: addrLine,
          postal_code: null,
          is_default: true,
          created_at: nowIso,
        });
      }
    }

    const sid = crypto.randomBytes(24).toString('hex');
    const session: DevSession = {
      id: sid,
      role: 'customer',
      user_id: cust.user_id ?? cust.id + 100,
      customer_id: cust.id,
      username: cust.phone,
      name: cust.name,
      phone: cust.phone,
      expires_at: Date.now() + SESSION_TTL_MS,
    };
    db.sessions[sid] = session;
    saveDevDb(db);

    appendSetCookie(
      res,
      buildCookieString(SESSION_COOKIE_NAME, sid, {
        httpOnly: true,
        maxAgeSeconds: Math.floor(SESSION_TTL_MS / 1000),
        secure: isHttpsRequest(req),
      }),
    );

    const formattedCustomer = formatCustomerPayload(db, cust);
    sendSuccess(res, {
      user: {
        id: session.user_id,
        name: cust.name,
        phone: cust.phone,
        username: cust.phone,
        role: 'customer',
        customer: formattedCustomer,
      },
      role: 'customer',
      verification_token: null,
      customer: formattedCustomer,
    });
  });

  router.post('/api/v1/auth/admin/password/otp/request', (_req, res) => {
    sendError(
      res,
      501,
      'بازیابی پیامکی رمز مدیر در محیط تست محلی غیرفعال است؛ رمز را در فایل .env.local تغییر دهید.',
      'NOT_IMPLEMENTED_IN_DEV',
    );
  });

  // --- Public Storefront & Legal ---
  router.get('/api/v1/storefront', (_req, res) => {
    const db = getDevDb();
    const categories = db.categories
      .filter((c) => !c.archived_at && c.is_active)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        sort_order: c.sort_order,
        is_active: c.is_active,
        background_color: c.background_color,
        version: c.version,
      }));
    const activeCatIds = new Set(categories.map((c) => c.id));
    const items = db.menu_items
      .filter((m) => !m.archived_at && activeCatIds.has(m.category_id))
      .map((m) => formatMenuItemPayload(db, m));

    const now = new Date();
    sendSuccess(res, {
      categories,
      items,
      settings: db.settings,
      server_time: now.toISOString(),
      business_date: now.toISOString().slice(0, 10),
    });
  });

  router.get('/api/v1/legal/documents/:type/current', (req, res) => {
    const db = getDevDb();
    const doc = db.legal_documents.find((d) => d.type === req.params.type);
    if (!doc) {
      sendError(res, 404, 'سند قانونی یافت نشد.', 'NOT_FOUND');
      return;
    }
    sendSuccess(res, doc);
  });

  // --- Customer Account ---
  router.get('/api/v1/customer/profile', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const cust = db.customers.find((c) => c.id === req.devSession!.customer_id && !c.archived_at);
    if (!cust) {
      sendError(res, 404, 'پروفایل مشتری یافت نشد.', 'NOT_FOUND');
      return;
    }
    sendSuccess(res, formatCustomerPayload(db, cust));
  });

  router.patch('/api/v1/customer/profile', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const cust = db.customers.find((c) => c.id === req.devSession!.customer_id && !c.archived_at);
    if (!cust) {
      sendError(res, 404, 'پروفایل مشتری یافت نشد.', 'NOT_FOUND');
      return;
    }
    if (!parseVersionCheck(cust.version, req.body?.version)) {
      sendError(res, 409, 'اطلاعات مشتری به‌روزرسانی شده است. صفحه را تازه کنید.', 'VERSION_CONFLICT');
      return;
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      cust.name = req.body.name.trim();
    }
    if (req.body?.birth_date !== undefined) {
      cust.birth_date = req.body.birth_date ? String(req.body.birth_date) : null;
    }
    if (req.body?.gender === 'male' || req.body?.gender === 'female' || req.body?.gender === null) {
      cust.gender = req.body.gender;
    }
    cust.version += 1;
    saveDevDb(db);
    sendSuccess(res, formatCustomerPayload(db, cust));
  });

  router.get('/api/v1/customer/addresses', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const list = db.addresses.filter((a) => a.customer_id === req.devSession!.customer_id);
    sendSuccess(res, list);
  });

  router.post('/api/v1/customer/addresses', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const custId = req.devSession!.customer_id!;
    const addressLine = String(req.body?.address_line ?? '').trim();
    if (!addressLine) {
      sendError(res, 422, 'متن آدرس الزامی است.', 'VALIDATION_ERROR');
      return;
    }
    const isDefault = Boolean(req.body?.is_default) || !db.addresses.some((a) => a.customer_id === custId);
    if (isDefault) {
      db.addresses.filter((a) => a.customer_id === custId).forEach((a) => {
        a.is_default = false;
      });
    }
    const addr = {
      id: db.counters.nextAddressId++,
      customer_id: custId,
      label: String(req.body?.label ?? 'منزل').trim() || 'منزل',
      recipient_name: String(req.body?.recipient_name ?? req.devSession!.name).trim(),
      recipient_phone: normalizeIranPhone(req.body?.recipient_phone) || req.devSession!.phone || '',
      address_line: addressLine,
      postal_code: req.body?.postal_code ? String(req.body.postal_code).trim() : null,
      is_default: isDefault,
      created_at: new Date().toISOString(),
    };
    db.addresses.push(addr);
    saveDevDb(db);
    sendSuccess(res, addr, undefined, 201);
  });

  router.patch('/api/v1/customer/addresses/:id', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const custId = req.devSession!.customer_id!;
    const addr = db.addresses.find((a) => a.id === Number(req.params.id) && a.customer_id === custId);
    if (!addr) {
      sendError(res, 404, 'آدرس یافت نشد.', 'NOT_FOUND');
      return;
    }
    if (typeof req.body?.address_line === 'string' && req.body.address_line.trim()) {
      addr.address_line = req.body.address_line.trim();
    }
    if (typeof req.body?.label === 'string' && req.body.label.trim()) {
      addr.label = req.body.label.trim();
    }
    if (req.body?.is_default === true) {
      db.addresses.filter((a) => a.customer_id === custId).forEach((a) => {
        a.is_default = a.id === addr.id;
      });
    }
    saveDevDb(db);
    sendSuccess(res, addr);
  });

  router.delete('/api/v1/customer/addresses/:id', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const custId = req.devSession!.customer_id!;
    const idx = db.addresses.findIndex((a) => a.id === Number(req.params.id) && a.customer_id === custId);
    if (idx === -1) {
      sendError(res, 404, 'آدرس یافت نشد.', 'NOT_FOUND');
      return;
    }
    db.addresses.splice(idx, 1);
    saveDevDb(db);
    sendSuccess(res, null);
  });

  // --- Customer Checkout & Orders ---
  router.post('/api/v1/coupons/validate', requireAuth('customer'), (req, res) => {
    const code = String(req.body?.code ?? '').trim().toUpperCase();
    if (code === 'OTRAGH10') {
      sendSuccess(res, {
        valid: true,
        discount_amount: 0,
        rejection_reason: null,
        coupon: { code: 'OTRAGH10', type: 'percent', value: 10 },
      });
      return;
    }
    sendSuccess(res, {
      valid: false,
      rejection_reason: 'کد تخفیف معتبر نیست.',
    });
  });

  router.post('/api/v1/checkout/quote', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const lines: Array<{
      menu_item_id: number;
      name: string;
      quantity: number;
      unit: 'portion' | 'kg';
      unit_price: number;
      line_subtotal: number;
    }> = [];

    for (const row of rawItems) {
      const itemId = Number(row?.menu_item_id);
      const qty = Number(row?.quantity);
      const menuItem = db.menu_items.find((m) => m.id === itemId && !m.archived_at);
      if (!menuItem || !Number.isFinite(qty) || qty <= 0) {
        sendError(res, 422, 'اقلام سبد خرید معتبر نیست.', 'VALIDATION_ERROR');
        return;
      }
      const lineSubtotal = Math.round(menuItem.price * qty);
      lines.push({
        menu_item_id: menuItem.id,
        name: menuItem.name,
        quantity: qty,
        unit: menuItem.unit,
        unit_price: menuItem.price,
        line_subtotal: lineSubtotal,
      });
    }

    if (lines.length === 0) {
      sendError(res, 422, 'سبد خرید خالی است.', 'EMPTY_CART');
      return;
    }

    const subtotal = lines.reduce((sum, l) => sum + l.line_subtotal, 0);
    const couponCode = req.body?.coupon_code ? String(req.body.coupon_code).trim().toUpperCase() : null;
    const discountAmount = couponCode === 'OTRAGH10' ? Math.round(subtotal * 0.1) : 0;
    const freeDeliveryApplied =
      db.settings.free_delivery_enabled &&
      subtotal >= db.settings.free_delivery_minimum_subtotal;
    const deliveryFee = freeDeliveryApplied ? 0 : db.settings.delivery_fee;
    const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee);

    const termsDoc = db.legal_documents.find((d) => d.type === 'online_order_terms');
    const token = `qt-${crypto.randomUUID()}`;
    const quote = {
      token,
      customer_id: req.devSession!.customer_id,
      order_type: (req.body?.order_type === 'preorder' ? 'preorder' : 'immediate') as 'immediate' | 'preorder',
      delivery_date: req.body?.delivery_date ? String(req.body.delivery_date) : null,
      delivery_slot_id: req.body?.delivery_slot_id ? String(req.body.delivery_slot_id) : null,
      subtotal,
      discount_amount: discountAmount,
      tax_amount: 0,
      delivery_fee: deliveryFee,
      total_amount: totalAmount,
      coupon_code: couponCode === 'OTRAGH10' ? 'OTRAGH10' : null,
      free_delivery_applied: freeDeliveryApplied,
      accepted_terms_version: termsDoc?.version ?? 1,
      terms_content_hash: termsDoc?.content_hash ?? '',
      lines,
      expires_at: Date.now() + QUOTE_TTL_MS,
    };
    db.quotes[token] = quote;
    saveDevDb(db);

    sendSuccess(res, {
      quote_token: quote.token,
      expires_at: new Date(quote.expires_at).toISOString(),
      order_type: quote.order_type,
      delivery_date: quote.delivery_date,
      delivery_slot_id: quote.delivery_slot_id,
      subtotal: quote.subtotal,
      discount_amount: quote.discount_amount,
      tax_amount: quote.tax_amount,
      delivery_fee: quote.delivery_fee,
      total_amount: quote.total_amount,
      coupon_code: quote.coupon_code,
      free_delivery_applied: quote.free_delivery_applied,
      accepted_terms_version: quote.accepted_terms_version,
      terms_content_hash: quote.terms_content_hash,
      lines: quote.lines,
    });
  });

  router.post('/api/v1/orders', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const idemKey = String(req.headers['idempotency-key'] ?? '').trim();
    if (idemKey && db.idempotency[`cust-order:${idemKey}`]) {
      const cached = db.idempotency[`cust-order:${idemKey}`];
      res.status(cached.status).json(cached.body);
      return;
    }

    const quoteToken = String(req.body?.quote_token ?? '');
    const quote = db.quotes[quoteToken];
    if (!quote || quote.expires_at < Date.now()) {
      sendError(res, 422, 'پیش‌فاکتور منقضی شده یا نامعتبر است.', 'INVALID_QUOTE');
      return;
    }

    const custId = req.devSession!.customer_id!;
    const addrId = req.body?.address_id ? Number(req.body.address_id) : null;
    const matchedAddr = addrId ? db.addresses.find((a) => a.id === addrId && a.customer_id === custId) : null;
    const deliveryAddress = matchedAddr
      ? matchedAddr.address_line
      : req.body?.delivery_address?.address_line || null;

    const paymentMethod =
      req.body?.payment_method === 'cash' || req.body?.payment_method === 'pos'
        ? req.body.payment_method
        : 'online';

    const orderId = db.counters.nextOrderId++;
    const orderNumber = String(db.counters.nextOrderNumber++);
    const nowIso = new Date().toISOString();

    for (const line of quote.lines) {
      const m = db.menu_items.find((it) => it.id === line.menu_item_id);
      if (m && m.tracks_daily_stock) {
        m.available_quantity = Math.max(0, m.available_quantity - line.quantity);
        if (m.available_quantity === 0) m.is_available = false;
      }
    }

    const order: DevOrder = {
      id: orderId,
      order_number: orderNumber,
      status: 'pending',
      order_type: quote.order_type,
      payment_method: paymentMethod,
      payment_status: 'unpaid',
      invoice_editable: true,
      subtotal: quote.subtotal,
      discount_amount: quote.discount_amount,
      tax_amount: quote.tax_amount,
      delivery_fee: quote.delivery_fee,
      total_amount: quote.total_amount,
      customer_id: custId,
      notes: req.body?.notes ? String(req.body.notes).trim() : null,
      delivery_address: deliveryAddress,
      delivery_date: quote.delivery_date,
      delivery_slot_id: quote.delivery_slot_id,
      is_snappfood: false,
      items: quote.lines.map((l) => ({
        id: db.counters.nextOrderItemId++,
        menu_item_id: l.menu_item_id,
        name: l.name,
        unit_price: l.unit_price,
        quantity: l.quantity,
        unit: l.unit,
        line_subtotal: l.line_subtotal,
      })),
      status_history: [
        {
          from_status: null,
          to_status: 'pending',
          reason: 'ثبت سفارش آنلاین توسط مشتری',
          actor_user_id: req.devSession!.user_id,
          meta: null,
          created_at: nowIso,
        },
      ],
      rating: null,
      feedback_comment: null,
      invoice_sms_status: 'unsent',
      invoice_sms_sent_at: null,
      invoice_sms_count: 0,
      version: 1,
      created_at: nowIso,
    };

    delete db.quotes[quoteToken];
    db.orders.unshift(order);
    recalcCustomerTotals(db, custId);

    const responseBody = {
      success: true,
      data: {
        order: formatAdminOrder(db, order),
      },
    };
    if (idemKey) {
      db.idempotency[`cust-order:${idemKey}`] = { status: 201, body: responseBody, created_at: nowIso };
    }
    saveDevDb(db);
    res.status(201).json(responseBody);
  });

  // Start Online Checkout Payment via Zibal (Customer session required)
  router.post('/api/v1/orders/:id/payments', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const order = db.orders.find(
      (o) => o.id === Number(req.params.id) && o.customer_id === req.devSession!.customer_id,
    );
    if (!order) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }

    const idemKey = String(req.headers['idempotency-key'] ?? '').trim();
    const idemCacheKey = idemKey ? `cust-pay:${order.id}:${idemKey}` : '';
    if (idemCacheKey && db.idempotency[idemCacheKey]) {
      const cached = db.idempotency[idemCacheKey];
      res.status(cached.status).json(cached.body);
      return;
    }

    if (order.status === 'cancelled' || order.status === 'voided') {
      sendError(res, 422, 'سفارش لغو یا باطل شده قابل پرداخت نیست.', 'ORDER_CANCELLED');
      return;
    }
    if (order.payment_status === 'paid') {
      sendError(res, 409, 'این سفارش قبلاً با موفقیت پرداخت شده است.', 'ALREADY_PAID');
      return;
    }

    const metrics = deriveOrderPaymentMetrics(db, order);
    if (metrics.remaining_amount <= 0) {
      sendError(res, 422, 'مبلغ قابل پرداختی برای این سفارش باقی نمانده است.', 'ZERO_PAYABLE_AMOUNT');
      return;
    }

    const origin = getRequestOrigin(req);
    const returnUrl = sanitizeSameOriginReturnUrl(
      req.body?.return_url,
      origin,
      `/orders?invoice=${encodeURIComponent(order.order_number)}&orderId=${order.id}`,
    );

    const session = createGatewayTransactionSession(db, {
      order,
      link: null,
      payableAmountToman: metrics.remaining_amount,
      returnUrl,
      origin,
    });

    const responseBody = {
      success: true,
      data: session.responsePayload,
    };
    if (idemCacheKey) {
      db.idempotency[idemCacheKey] = {
        status: 201,
        body: responseBody,
        created_at: new Date().toISOString(),
      };
    }
    saveDevDb(db);
    res.status(201).json(responseBody);
  });

  router.get('/api/v1/orders/:id/payment-status', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const order = db.orders.find(
      (o) => o.id === Number(req.params.id) && o.customer_id === req.devSession!.customer_id,
    );
    if (!order) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }

    const metrics = deriveOrderPaymentMetrics(db, order);
    const trackIdQuery = typeof req.query.trackId === 'string' ? req.query.trackId.trim() : '';
    const requestedPayment = trackIdQuery
      ? db.payments.find((p) => p.order_id === order.id && p.track_id === trackIdQuery) ?? metrics.latest_payment
      : metrics.latest_payment;

    const latestPaymentPayload = requestedPayment
      ? {
          id: requestedPayment.id,
          order_id: requestedPayment.order_id,
          payment_link_id: requestedPayment.payment_link_id,
          amount: requestedPayment.amount,
          paid_amount: requestedPayment.status === 'paid' ? requestedPayment.amount : metrics.paid_amount,
          remaining_amount: metrics.remaining_amount,
          currency: 'IRT' as const,
          gateway: 'zibal' as const,
          status: order.payment_status === 'paid' ? 'paid' : requestedPayment.status,
          track_id: requestedPayment.track_id,
          ref_number: requestedPayment.ref_number,
          card_number: requestedPayment.card_number,
          message: requestedPayment.message,
          verified_at: requestedPayment.verified_at,
          created_at: requestedPayment.created_at,
          updated_at: requestedPayment.updated_at,
        }
      : null;

    const canRetry =
      order.status !== 'cancelled' &&
      order.status !== 'voided' &&
      order.payment_status !== 'paid' &&
      metrics.remaining_amount > 0;

    sendSuccess(res, {
      order_id: order.id,
      order_number: order.order_number,
      order_status: order.status,
      payment_method: order.payment_method,
      payment_status: order.payment_status,
      total_amount: order.total_amount,
      paid_amount: metrics.paid_amount,
      remaining_amount: metrics.remaining_amount,
      currency: 'IRT',
      can_retry_payment: canRetry,
      latest_payment: latestPaymentPayload,
      attempts: metrics.attempts,
    });
  });

  router.post('/api/v1/orders/:id/payments/verify', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const order = db.orders.find(
      (o) => o.id === Number(req.params.id) && o.customer_id === req.devSession!.customer_id,
    );
    if (!order) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }
    const trackId = String(req.body?.trackId ?? req.body?.track_id ?? '').trim();
    const metrics = deriveOrderPaymentMetrics(db, order);
    const matched = trackId
      ? db.payments.find((p) => p.order_id === order.id && p.track_id === trackId) ?? metrics.latest_payment
      : metrics.latest_payment;

    sendSuccess(res, {
      verified: order.payment_status === 'paid',
      order_id: order.id,
      payment_status: order.payment_status,
      ref_number: matched?.ref_number ?? null,
      track_id: matched?.track_id ?? null,
      paid_amount: metrics.paid_amount,
      remaining_amount: metrics.remaining_amount,
    });
  });

  // --- Public Unauthenticated Payment Link Endpoints (/pay/:token) ---
  router.get('/api/v1/payment-links/:token', (req, res) => {
    const db = getDevDb();
    const rawToken = String(req.params.token ?? '').trim();
    const tokenHash = hashPaymentToken(rawToken);
    const link = db.payment_links.find((l) => l.token_hash === tokenHash);
    if (!link) {
      sendError(res, 404, 'لینک پرداخت معتبر نیست یا یافت نشد.', 'PAYMENT_LINK_NOT_FOUND');
      return;
    }
    const order = db.orders.find((o) => o.id === link.order_id);
    if (!order) {
      sendError(res, 404, 'فاکتور مرتبط با این لینک یافت نشد.', 'ORDER_NOT_FOUND');
      return;
    }
    sendSuccess(res, formatPublicPaymentLinkPayload(db, link, order));
  });

  router.post('/api/v1/payment-links/:token/payments', (req, res) => {
    const db = getDevDb();
    const rawToken = String(req.params.token ?? '').trim();
    const tokenHash = hashPaymentToken(rawToken);
    const link = db.payment_links.find((l) => l.token_hash === tokenHash);
    if (!link) {
      sendError(res, 404, 'لینک پرداخت معتبر نیست یا یافت نشد.', 'PAYMENT_LINK_NOT_FOUND');
      return;
    }
    const order = db.orders.find((o) => o.id === link.order_id);
    if (!order) {
      sendError(res, 404, 'فاکتور مرتبط با این لینک یافت نشد.', 'ORDER_NOT_FOUND');
      return;
    }

    const idemKey = String(req.headers['idempotency-key'] ?? '').trim();
    const idemCacheKey = idemKey ? `pub-pay:${link.id}:${idemKey}` : '';
    if (idemCacheKey && db.idempotency[idemCacheKey]) {
      const cached = db.idempotency[idemCacheKey];
      res.status(cached.status).json(cached.body);
      return;
    }

    const derivedStatus = derivePaymentLinkStatus(link, order);
    if (derivedStatus === 'paid') {
      sendError(res, 409, 'این فاکتور قبلاً پرداخت شده است.', 'ALREADY_PAID');
      return;
    }
    if (derivedStatus === 'cancelled') {
      sendError(res, 422, 'این سفارش لغو شده و قابل پرداخت نیست.', 'ORDER_CANCELLED');
      return;
    }
    if (derivedStatus === 'amount_changed') {
      sendError(
        res,
        409,
        'مبلغ فاکتور پس از صدور لینک تغییر کرده است. لطفاً لینک جدید دریافت کنید.',
        'AMOUNT_CHANGED',
      );
      return;
    }
    if (derivedStatus === 'disabled') {
      sendError(res, 403, 'این لینک پرداخت غیرفعال شده است.', 'PAYMENT_LINK_DISABLED');
      return;
    }
    if (derivedStatus === 'expired') {
      sendError(res, 410, 'مهلت استفاده از این لینک پرداخت به پایان رسیده است.', 'PAYMENT_LINK_EXPIRED');
      return;
    }

    const metrics = deriveOrderPaymentMetrics(db, order);
    if (metrics.remaining_amount <= 0) {
      sendError(res, 409, 'مانده قابل پرداختی برای این فاکتور وجود ندارد.', 'ZERO_PAYABLE_AMOUNT');
      return;
    }

    const origin = getRequestOrigin(req);
    const returnUrl = sanitizeSameOriginReturnUrl(
      req.body?.return_url,
      origin,
      `/pay/${encodeURIComponent(rawToken)}`,
    );

    const session = createGatewayTransactionSession(db, {
      order,
      link,
      payableAmountToman: metrics.remaining_amount,
      returnUrl,
      origin,
    });

    const responseBody = {
      success: true,
      data: session.responsePayload,
    };
    if (idemCacheKey) {
      db.idempotency[idemCacheKey] = {
        status: 201,
        body: responseBody,
        created_at: new Date().toISOString(),
      };
    }
    saveDevDb(db);
    res.status(201).json(responseBody);
  });

  router.get('/api/v1/payment-links/:token/status', (req, res) => {
    const db = getDevDb();
    const rawToken = String(req.params.token ?? '').trim();
    const tokenHash = hashPaymentToken(rawToken);
    const link = db.payment_links.find((l) => l.token_hash === tokenHash);
    if (!link) {
      sendError(res, 404, 'لینک پرداخت معتبر نیست یا یافت نشد.', 'PAYMENT_LINK_NOT_FOUND');
      return;
    }
    const order = db.orders.find((o) => o.id === link.order_id);
    if (!order) {
      sendError(res, 404, 'فاکتور مرتبط با این لینک یافت نشد.', 'ORDER_NOT_FOUND');
      return;
    }
    const view = formatPublicPaymentLinkPayload(db, link, order);
    sendSuccess(res, {
      link_status: view.link_status,
      payment_status: view.payment_status,
      amount_changed: view.amount_changed,
      order_status: view.order_status,
      payable_amount: view.payable_amount,
      paid_amount: view.paid_amount,
      total_amount: view.total_amount,
      expires_at: view.expires_at,
      latest_payment: view.latest_payment,
    });
  });

  router.get('/api/v1/orders', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    let list = db.orders.filter((o) => o.customer_id === req.devSession!.customer_id);
    if (req.query.status) {
      list = list.filter((o) => o.status === String(req.query.status));
    }
    if (req.query.order_number) {
      const target = normalizeDigits(req.query.order_number).replace(/\D/g, '');
      list = list.filter((o) => o.order_number.includes(target));
    }
    sendSuccess(res, list.map((o) => formatAdminOrder(db, o)));
  });

  router.get('/api/v1/orders/:id', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const o = db.orders.find(
      (ord) => ord.id === Number(req.params.id) && ord.customer_id === req.devSession!.customer_id,
    );
    if (!o) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }
    sendSuccess(res, formatAdminOrder(db, o));
  });

  router.get('/api/v1/orders/:id/status', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const o = db.orders.find(
      (ord) => ord.id === Number(req.params.id) && ord.customer_id === req.devSession!.customer_id,
    );
    if (!o) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }
    sendSuccess(res, { status: o.status, version: o.version });
  });

  router.post('/api/v1/orders/:id/cancel', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const o = db.orders.find(
      (ord) => ord.id === Number(req.params.id) && ord.customer_id === req.devSession!.customer_id,
    );
    if (!o) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }
    if (o.status !== 'pending') {
      sendError(res, 422, 'فقط سفارش‌های در انتظار قابل لغو هستند.', 'INVALID_STATUS');
      return;
    }
    const prevStatus = o.status;
    o.status = 'cancelled';
    o.invoice_editable = false;
    o.version += 1;
    o.status_history.push({
      from_status: prevStatus,
      to_status: 'cancelled',
      reason: String(req.body?.reason ?? 'لغو توسط مشتری'),
      actor_user_id: req.devSession!.user_id,
      meta: null,
      created_at: new Date().toISOString(),
    });
    recalcCustomerTotals(db, o.customer_id);
    saveDevDb(db);
    sendSuccess(res, formatAdminOrder(db, o));
  });

  router.put('/api/v1/orders/:id/feedback', requireAuth('customer'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const o = db.orders.find(
      (ord) => ord.id === Number(req.params.id) && ord.customer_id === req.devSession!.customer_id,
    );
    if (!o) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }
    const rating = Number(req.body?.rating);
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      sendError(res, 422, 'امتیاز باید بین ۱ تا ۵ باشد.', 'VALIDATION_ERROR');
      return;
    }
    o.rating = rating;
    o.feedback_comment = req.body?.comment ? String(req.body.comment).trim() : null;
    o.version += 1;
    saveDevDb(db);
    sendSuccess(res, { rating: o.rating, comment: o.feedback_comment });
  });

  // --- Admin Endpoints (all require admin session) ---
  router.get('/api/v1/admin/dashboard', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const rangeStr = req.query.range ? String(req.query.range) : 'all';
    const { from, to } = parseDashboardRange(rangeStr);

    const inRangeOrders = db.orders.filter((o) => {
      if (o.status === 'cancelled' || o.status === 'voided') return false;
      if (!from) return true;
      const created = Date.parse(o.created_at);
      return Number.isFinite(created) ? created >= from.getTime() : true;
    });

    const eligibleSales = inRangeOrders.filter(
      (o) => o.status === 'completed' || o.payment_status === 'paid',
    );
    const totalAmount = eligibleSales.reduce((s, o) => s + o.total_amount, 0);
    const paidAmount = inRangeOrders
      .filter((o) => o.payment_status === 'paid')
      .reduce((s, o) => s + o.total_amount, 0);

    const itemMap = new Map<string, { name: string; quantity: number; revenue: number; unit?: string }>();
    for (const o of eligibleSales) {
      for (const it of o.items) {
        const cur = itemMap.get(it.name) ?? { name: it.name, quantity: 0, revenue: 0, unit: it.unit };
        cur.quantity = Math.round((cur.quantity + it.quantity) * 1000) / 1000;
        cur.revenue += it.line_subtotal;
        if (!cur.unit && it.unit) cur.unit = it.unit;
        itemMap.set(it.name, cur);
      }
    }
    const topItems = Array.from(itemMap.values())
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue);

    const newCustomersCount = db.customers.filter((c) => {
      if (c.archived_at) return false;
      if (!from) return true;
      const created = Date.parse(c.created_at);
      return Number.isFinite(created) ? created >= from.getTime() : false;
    }).length;

    sendSuccess(res, {
      range: { from: from ? from.toISOString() : '', to: to.toISOString() },
      sales: {
        total_amount: totalAmount,
        orders_count: eligibleSales.length,
        average_ticket: eligibleSales.length > 0 ? Math.round(totalAmount / eligibleSales.length) : 0,
      },
      payments: { paid_amount: paidAmount },
      customers: { new_count: newCustomersCount },
      top_items: topItems,
    });
  });

  // Admin Settings
  router.get('/api/v1/admin/settings', requireAuth('admin'), (_req, res) => {
    const db = getDevDb();
    sendSuccess(res, db.settings);
  });

  router.patch('/api/v1/admin/settings', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    if (!parseVersionCheck(db.settings.version, req.body?.version)) {
      sendError(res, 409, 'تنظیمات در جای دیگری تغییر کرده است. صفحه را تازه کنید.', 'VERSION_CONFLICT');
      return;
    }
    const s = db.settings;
    if (typeof req.body?.store_name === 'string') s.store_name = req.body.store_name.trim();
    if (req.body?.phone !== undefined) s.phone = String(req.body.phone ?? '').trim();
    if (req.body?.address !== undefined) s.address = String(req.body.address ?? '').trim();
    if (req.body?.working_hours !== undefined) s.working_hours = String(req.body.working_hours ?? '').trim();
    if (req.body?.delivery_fee !== undefined) {
      const fee = Number(req.body.delivery_fee);
      if (Number.isFinite(fee) && fee >= 0) s.delivery_fee = Math.round(fee);
    }
    if (req.body?.is_open !== undefined) s.is_open = Boolean(req.body.is_open);
    if (req.body?.online_ordering_enabled !== undefined) {
      s.online_ordering_enabled = Boolean(req.body.online_ordering_enabled);
    }
    if (req.body?.daily_capacity !== undefined) {
      const cap = Number(req.body.daily_capacity);
      if (Number.isFinite(cap) && cap >= 0) s.daily_capacity = Math.round(cap);
    }
    if (req.body?.display_money_unit === 'toman' || req.body?.display_money_unit === 'rial') {
      s.display_money_unit = req.body.display_money_unit;
    }
    s.version += 1;
    saveDevDb(db);
    sendSuccess(res, s);
  });

  // Admin Categories
  router.post('/api/v1/admin/menu/categories', requireAuth('admin'), (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    if (!name) {
      sendError(res, 422, 'نام دسته‌بندی الزامی است.', 'VALIDATION_ERROR');
      return;
    }
    const db = getDevDb();
    const id = db.counters.nextCategoryId++;
    const cat = {
      id,
      name,
      slug: String(req.body?.slug ?? `cat-${id}`),
      sort_order: Number(req.body?.sort_order ?? db.categories.length + 1),
      is_active: req.body?.is_active !== undefined ? Boolean(req.body.is_active) : true,
      background_color: typeof req.body?.background_color === 'string' ? req.body.background_color : undefined,
      version: 1,
      archived_at: null,
    };
    db.categories.push(cat);
    saveDevDb(db);
    sendSuccess(res, cat, undefined, 201);
  });

  router.patch('/api/v1/admin/menu/categories/:id', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const cat = db.categories.find((c) => c.id === Number(req.params.id) && !c.archived_at);
    if (!cat) {
      sendError(res, 404, 'دسته‌بندی یافت نشد.', 'NOT_FOUND');
      return;
    }
    if (!parseVersionCheck(cat.version, req.body?.version)) {
      sendError(res, 409, 'تداخل نسخه دسته‌بندی.', 'VERSION_CONFLICT');
      return;
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim()) cat.name = req.body.name.trim();
    if (typeof req.body?.slug === 'string') cat.slug = req.body.slug;
    if (req.body?.sort_order !== undefined) cat.sort_order = Number(req.body.sort_order);
    if (req.body?.is_active !== undefined) cat.is_active = Boolean(req.body.is_active);
    cat.version += 1;
    saveDevDb(db);
    sendSuccess(res, cat);
  });

  router.delete('/api/v1/admin/menu/categories/:id', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const cat = db.categories.find((c) => c.id === Number(req.params.id) && !c.archived_at);
    if (!cat) {
      sendError(res, 404, 'دسته‌بندی یافت نشد.', 'NOT_FOUND');
      return;
    }
    cat.archived_at = new Date().toISOString();
    cat.is_active = false;
    saveDevDb(db);
    sendSuccess(res, { archived: true });
  });

  // Admin Menu Items
  router.post('/api/v1/admin/menu/items', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const name = String(req.body?.name ?? '').trim();
    const categoryId = Number(req.body?.category_id);
    const price = Number(req.body?.price);
    if (!name || !Number.isFinite(categoryId) || !Number.isFinite(price) || price < 0) {
      sendError(res, 422, 'اطلاعات آیتم منو نامعتبر است.', 'VALIDATION_ERROR');
      return;
    }
    const id = db.counters.nextMenuItemId++;
    const unit = req.body?.unit === 'kg' || req.body?.sales_unit === 'kg' ? 'kg' : 'portion';
    const tracksDailyStock = Boolean(req.body?.tracks_daily_stock);
    const availableQuantity = tracksDailyStock ? Math.max(0, Number(req.body?.daily_stock ?? req.body?.available_quantity ?? 0)) : 0;
    const item: DevMenuItem = {
      id,
      category_id: categoryId,
      name,
      slug: `item-${id}`,
      description: String(req.body?.description ?? ''),
      price: Math.round(price),
      unit,
      sales_unit: unit,
      is_available: req.body?.is_available !== undefined ? Boolean(req.body.is_available) : true,
      is_sellable_today: req.body?.is_available !== undefined ? Boolean(req.body.is_available) : true,
      tracks_daily_stock: tracksDailyStock,
      available_quantity: availableQuantity,
      media_id: req.body?.media_id ? Number(req.body.media_id) : null,
      version: 1,
      archived_at: null,
    };
    db.menu_items.unshift(item);
    saveDevDb(db);
    sendSuccess(res, formatMenuItemPayload(db, item), undefined, 201);
  });

  router.patch('/api/v1/admin/menu/items/:id', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const item = db.menu_items.find((m) => m.id === Number(req.params.id) && !m.archived_at);
    if (!item) {
      sendError(res, 404, 'آیتم منو یافت نشد.', 'NOT_FOUND');
      return;
    }
    if (!parseVersionCheck(item.version, req.body?.version)) {
      sendError(res, 409, 'تداخل نسخه آیتم منو.', 'VERSION_CONFLICT');
      return;
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim()) item.name = req.body.name.trim();
    if (req.body?.category_id !== undefined) item.category_id = Number(req.body.category_id);
    if (req.body?.price !== undefined && Number.isFinite(Number(req.body.price))) {
      item.price = Math.max(0, Math.round(Number(req.body.price)));
    }
    if (req.body?.unit === 'kg' || req.body?.unit === 'portion' || req.body?.sales_unit === 'kg' || req.body?.sales_unit === 'portion') {
      const nextUnit = (req.body.sales_unit ?? req.body.unit) === 'kg' ? 'kg' : 'portion';
      item.unit = nextUnit;
      item.sales_unit = nextUnit;
    }
    if (req.body?.description !== undefined) item.description = String(req.body.description ?? '');
    if (req.body?.is_available !== undefined) {
      item.is_available = Boolean(req.body.is_available);
      item.is_sellable_today = Boolean(req.body.is_available);
    }
    if (req.body?.tracks_daily_stock !== undefined) {
      item.tracks_daily_stock = Boolean(req.body.tracks_daily_stock);
    }
    if (req.body?.daily_stock !== undefined) {
      if (req.body.daily_stock === null) {
        item.tracks_daily_stock = false;
        item.available_quantity = 0;
      } else {
        item.available_quantity = Math.max(0, Number(req.body.daily_stock));
      }
    }
    if (req.body?.media_id !== undefined) {
      item.media_id = req.body.media_id ? Number(req.body.media_id) : null;
    }
    item.version += 1;
    saveDevDb(db);
    sendSuccess(res, formatMenuItemPayload(db, item));
  });

  router.delete('/api/v1/admin/menu/items/:id', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const item = db.menu_items.find((m) => m.id === Number(req.params.id) && !m.archived_at);
    if (!item) {
      sendError(res, 404, 'آیتم منو یافت نشد.', 'NOT_FOUND');
      return;
    }
    item.archived_at = new Date().toISOString();
    item.is_available = false;
    saveDevDb(db);
    sendSuccess(res, { archived: true });
  });

  // Admin Customers
  router.get('/api/v1/admin/customers', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const includeArchived = req.query.include_archived === '1' || req.query.include_archived === 'true';
    const rawSearch = normalizeDigits(req.query.search).toLowerCase();
    const digitsSearch = rawSearch.replace(/\D/g, '');
    const segment = req.query.segment ? String(req.query.segment) : 'all';

    let list = db.customers.filter((c) => includeArchived || !c.archived_at);

    if (rawSearch) {
      list = list.filter((c) => {
        const nameMatch = c.name.toLowerCase().includes(rawSearch);
        const codeMatch =
          normalizeDigits(c.customer_code).includes(rawSearch) ||
          normalizeDigits(c.membership_code).includes(rawSearch);
        const phoneNormalized = normalizeIranPhone(c.phone) ?? c.phone;
        const phoneMatch =
          c.phone.includes(rawSearch) ||
          (digitsSearch.length > 0 && phoneNormalized.includes(digitsSearch));
        return nameMatch || codeMatch || phoneMatch;
      });
    }

    if (segment === 'churn') {
      list = list.filter((c) => c.total_orders >= 3);
    } else if (segment === 'inactive') {
      list = list.filter((c) => c.total_orders <= 1);
    } else if (segment === 'birthday_today') {
      list = list.filter((c) => Boolean(c.birth_date));
    }

    const sortField = String(req.query.sort ?? 'id');
    const dir = req.query.direction === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortField === 'total_spent') return (a.total_spent - b.total_spent) * dir;
      if (sortField === 'total_orders') return (a.total_orders - b.total_orders) * dir;
      if (sortField === 'name') return a.name.localeCompare(b.name, 'fa') * dir;
      return (a.id - b.id) * dir;
    });

    const page = Math.max(1, Number(req.query.page ?? 1) || 1);
    const perPage = Math.max(1, Math.min(200, Number(req.query.per_page ?? 50) || 50));
    const total = list.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const start = (page - 1) * perPage;
    const paged = list.slice(start, start + perPage).map((c) => formatCustomerPayload(db, c));

    sendSuccess(res, paged, { page, per_page: perPage, total, last_page: lastPage });
  });

  router.post('/api/v1/admin/customers', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const name = String(req.body?.name ?? '').trim();
    const phone = normalizeIranPhone(req.body?.phone);
    if (!name || !phone) {
      sendError(res, 422, 'نام و شماره همراه معتبر مشتری الزامی است.', 'VALIDATION_ERROR');
      return;
    }

    const dup = db.customers.find((c) => !c.archived_at && c.phone === phone);
    if (dup) {
      sendError(res, 409, 'مشتری با این شماره همراه از قبل وجود دارد.', 'DUPLICATE_PHONE');
      return;
    }

    const customCode = req.body?.customer_code ? normalizeDigits(req.body.customer_code).replace(/\D/g, '') : '';
    const autoCode = String(db.counters.nextCustomerCode++);
    const finalCode = customCode || autoCode;
    const id = db.counters.nextCustomerId++;
    const nowIso = new Date().toISOString();

    const cust: DevCustomer = {
      id,
      user_id: null,
      name,
      phone,
      membership_code: autoCode,
      customer_code: finalCode,
      customer_code_is_manual: Boolean(customCode),
      birth_date: req.body?.birth_date ? String(req.body.birth_date) : null,
      gender: req.body?.gender === 'male' || req.body?.gender === 'female' ? req.body.gender : null,
      notes: req.body?.notes ? String(req.body.notes).trim() : null,
      customer_source: req.body?.customer_source === 'snappfood' ? 'snappfood' : 'direct',
      created_by_admin: true,
      claimed_at: null,
      total_orders: 0,
      total_spent: 0,
      archived_at: null,
      version: 1,
      created_at: nowIso,
    };
    db.customers.unshift(cust);

    const addrLine = String(req.body?.address?.address_line ?? '').trim();
    if (addrLine) {
      db.addresses.push({
        id: db.counters.nextAddressId++,
        customer_id: id,
        label: String(req.body?.address?.label ?? 'منزل'),
        recipient_name: String(req.body?.address?.recipient_name ?? name),
        recipient_phone: normalizeIranPhone(req.body?.address?.recipient_phone) || phone,
        address_line: addrLine,
        postal_code: null,
        is_default: true,
        created_at: nowIso,
      });
    }

    saveDevDb(db);
    sendSuccess(res, formatCustomerPayload(db, cust), undefined, 201);
  });

  router.get('/api/v1/admin/customers/:id', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const cust = db.customers.find((c) => c.id === Number(req.params.id));
    if (!cust) {
      sendError(res, 404, 'مشتری یافت نشد.', 'NOT_FOUND');
      return;
    }
    sendSuccess(res, formatCustomerPayload(db, cust));
  });

  router.patch('/api/v1/admin/customers/:id', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const cust = db.customers.find((c) => c.id === Number(req.params.id) && !c.archived_at);
    if (!cust) {
      sendError(res, 404, 'مشتری یافت نشد.', 'NOT_FOUND');
      return;
    }
    if (!parseVersionCheck(cust.version, req.body?.version)) {
      sendError(res, 409, 'تداخل نسخه مشتری.', 'VERSION_CONFLICT');
      return;
    }

    if (typeof req.body?.name === 'string' && req.body.name.trim()) cust.name = req.body.name.trim();
    if (req.body?.phone !== undefined) {
      const normalized = normalizeIranPhone(req.body.phone);
      if (!normalized) {
        sendError(res, 422, 'شماره همراه نامعتبر است.', 'VALIDATION_ERROR');
        return;
      }
      const conflict = db.customers.find((c) => c.id !== cust.id && !c.archived_at && c.phone === normalized);
      if (conflict) {
        sendError(res, 409, 'این شماره برای مشتری دیگری ثبت شده است.', 'DUPLICATE_PHONE');
        return;
      }
      cust.phone = normalized;
    }
    if (req.body?.birth_date !== undefined) cust.birth_date = req.body.birth_date ? String(req.body.birth_date) : null;
    if (req.body?.gender === 'male' || req.body?.gender === 'female' || req.body?.gender === null) {
      cust.gender = req.body.gender;
    }
    if (req.body?.customer_code) {
      cust.customer_code = normalizeDigits(req.body.customer_code).replace(/\D/g, '') || cust.customer_code;
      cust.customer_code_is_manual = true;
    }
    if (req.body?.notes !== undefined) cust.notes = req.body.notes ? String(req.body.notes).trim() : null;
    if (req.body?.customer_source === 'snappfood' || req.body?.customer_source === 'direct') {
      cust.customer_source = req.body.customer_source;
    }

    const addrLine = String(req.body?.address?.address_line ?? '').trim();
    if (addrLine) {
      const existingAddr = db.addresses.find((a) => a.customer_id === cust.id && a.is_default)
        ?? db.addresses.find((a) => a.customer_id === cust.id);
      if (existingAddr) {
        existingAddr.address_line = addrLine;
        existingAddr.recipient_name = cust.name;
        existingAddr.recipient_phone = cust.phone;
      } else {
        db.addresses.push({
          id: db.counters.nextAddressId++,
          customer_id: cust.id,
          label: String(req.body?.address?.label ?? 'منزل'),
          recipient_name: cust.name,
          recipient_phone: cust.phone,
          address_line: addrLine,
          postal_code: null,
          is_default: true,
          created_at: new Date().toISOString(),
        });
      }
    }

    cust.version += 1;
    saveDevDb(db);
    sendSuccess(res, formatCustomerPayload(db, cust));
  });

  router.delete('/api/v1/admin/customers/:id', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const cust = db.customers.find((c) => c.id === Number(req.params.id) && !c.archived_at);
    if (!cust) {
      sendError(res, 404, 'مشتری یافت نشد.', 'NOT_FOUND');
      return;
    }
    if (!parseVersionCheck(cust.version, req.body?.version)) {
      sendError(res, 409, 'تداخل نسخه مشتری.', 'VERSION_CONFLICT');
      return;
    }
    cust.archived_at = new Date().toISOString();
    cust.version += 1;
    saveDevDb(db);
    sendSuccess(res, { archived: true, customer: formatCustomerPayload(db, cust) });
  });

  // Admin Orders
  router.get('/api/v1/admin/orders', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    let list = [...db.orders];

    if (req.query.customer_id) {
      list = list.filter((o) => o.customer_id === Number(req.query.customer_id));
    }
    if (req.query.status && req.query.status !== 'all') {
      list = list.filter((o) => o.status === String(req.query.status));
    }
    if (req.query.invoice_sms === 'sent') {
      list = list.filter((o) => o.invoice_sms_status === 'sent');
    } else if (req.query.invoice_sms === 'unsent') {
      list = list.filter((o) => o.invoice_sms_status !== 'sent');
    }
    if (req.query.search) {
      const q = normalizeDigits(req.query.search).toLowerCase();
      const digitsQ = q.replace(/\D/g, '');
      list = list.filter((o) => {
        const cust = db.customers.find((c) => c.id === o.customer_id);
        const orderMatch = o.order_number.includes(q) || (digitsQ && o.order_number.includes(digitsQ));
        const nameMatch = cust?.name.toLowerCase().includes(q);
        const phoneMatch = cust?.phone.includes(q) || (digitsQ && cust?.phone.includes(digitsQ));
        const itemsMatch = o.items.some((it) => it.name.toLowerCase().includes(q));
        return Boolean(orderMatch || nameMatch || phoneMatch || itemsMatch);
      });
    }

    list.sort((a, b) => b.id - a.id);

    const page = Math.max(1, Number(req.query.page ?? 1) || 1);
    const perPage = Math.max(1, Math.min(200, Number(req.query.per_page ?? 50) || 50));
    const total = list.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const start = (page - 1) * perPage;
    const paged = list.slice(start, start + perPage).map((o) => formatAdminOrder(db, o));

    sendSuccess(res, paged, { page, per_page: perPage, total, last_page: lastPage });
  });

  router.post('/api/v1/admin/orders', requireAuth('admin'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const idemKey = String(req.headers['idempotency-key'] ?? '').trim();
    if (idemKey && db.idempotency[`admin-order:${idemKey}`]) {
      const cached = db.idempotency[`admin-order:${idemKey}`];
      res.status(cached.status).json(cached.body);
      return;
    }

    const customerId = Number(req.body?.customer_id);
    const cust = db.customers.find((c) => c.id === customerId && !c.archived_at);
    if (!cust) {
      sendError(res, 422, 'مشتری انتخاب‌شده یافت نشد.', 'VALIDATION_ERROR');
      return;
    }

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const items = [];
    for (const row of rawItems) {
      const menuItemId = Number(row?.menu_item_id);
      const qty = Number(row?.quantity);
      const menuItem = db.menu_items.find((m) => m.id === menuItemId && !m.archived_at);
      if (!menuItem || !Number.isFinite(qty) || qty <= 0) {
        sendError(res, 422, 'آیتم سفارش معتبر نیست.', 'VALIDATION_ERROR');
        return;
      }
      if (menuItem.tracks_daily_stock) {
        menuItem.available_quantity = Math.max(0, menuItem.available_quantity - qty);
        if (menuItem.available_quantity === 0) menuItem.is_available = false;
      }
      const lineSubtotal = Math.round(menuItem.price * qty);
      items.push({
        id: db.counters.nextOrderItemId++,
        menu_item_id: menuItem.id,
        name: menuItem.name,
        unit_price: menuItem.price,
        quantity: qty,
        unit: menuItem.unit,
        line_subtotal: lineSubtotal,
      });
    }

    if (items.length === 0) {
      sendError(res, 422, 'حداقل یک قلم کالا لازم است.', 'VALIDATION_ERROR');
      return;
    }

    const subtotal = items.reduce((sum, it) => sum + it.line_subtotal, 0);
    const discountAmount = Math.max(0, Math.round(Number(req.body?.discount ?? 0) || 0));
    const deliveryFee = Math.max(0, Math.round(Number(req.body?.delivery_fee ?? 0) || 0));
    const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee);
    const paymentMethod =
      req.body?.payment_method === 'cash' ||
      req.body?.payment_method === 'online' ||
      req.body?.payment_method === 'card_to_card'
        ? req.body.payment_method
        : 'pos';

    const orderId = db.counters.nextOrderId++;
    const orderNumber = String(db.counters.nextOrderNumber++);
    const nowIso = new Date().toISOString();
    const defaultAddr = db.addresses.find((a) => a.customer_id === cust.id && a.is_default)?.address_line ?? null;

    const order: DevOrder = {
      id: orderId,
      order_number: orderNumber,
      status: 'confirmed',
      order_type: 'immediate',
      payment_method: paymentMethod,
      payment_status: 'unpaid',
      invoice_editable: true,
      subtotal,
      discount_amount: discountAmount,
      tax_amount: 0,
      delivery_fee: deliveryFee,
      total_amount: totalAmount,
      customer_id: cust.id,
      notes: req.body?.notes ? String(req.body.notes).trim() : null,
      delivery_address: defaultAddr,
      delivery_date: null,
      delivery_slot_id: null,
      is_snappfood: Boolean(req.body?.is_snappfood),
      items,
      status_history: [
        {
          from_status: null,
          to_status: 'confirmed',
          reason: 'ثبت سفارش از صندوق مدیریت',
          actor_user_id: req.devSession!.user_id,
          meta: null,
          created_at: nowIso,
        },
      ],
      rating: null,
      feedback_comment: null,
      invoice_sms_status: 'unsent',
      invoice_sms_sent_at: null,
      invoice_sms_count: 0,
      version: 1,
      created_at: nowIso,
    };

    db.orders.unshift(order);
    recalcCustomerTotals(db, cust.id);

    const responseBody = {
      success: true,
      data: {
        order: formatAdminOrder(db, order),
      },
    };
    if (idemKey) {
      db.idempotency[`admin-order:${idemKey}`] = { status: 201, body: responseBody, created_at: nowIso };
    }
    saveDevDb(db);
    res.status(201).json(responseBody);
  });

  router.get('/api/v1/admin/orders/:id', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const order = db.orders.find((o) => o.id === Number(req.params.id));
    if (!order) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }
    sendSuccess(res, formatAdminOrder(db, order));
  });

  router.patch('/api/v1/admin/orders/:id', requireAuth('admin'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const order = db.orders.find((o) => o.id === Number(req.params.id));
    if (!order) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }
    if (!order.invoice_editable || order.payment_status === 'paid') {
      sendError(res, 422, 'این فاکتور قابل ویرایش نیست.', 'INVOICE_LOCKED');
      return;
    }
    if (!parseVersionCheck(order.version, req.body?.version)) {
      sendError(res, 409, 'تداخل نسخه سفارش.', 'VERSION_CONFLICT');
      return;
    }

    const reason = String(req.body?.reason ?? '').trim();
    if (reason.length < 3) {
      sendError(res, 422, 'دلیل ویرایش حداقل ۳ کاراکتر الزامی است.', 'VALIDATION_ERROR');
      return;
    }

    const beforeTotal = order.total_amount;
    if (Array.isArray(req.body?.items) && req.body.items.length > 0) {
      const nextItems = [];
      for (const row of req.body.items) {
        const menuItemId = Number(row?.menu_item_id);
        const qty = Number(row?.quantity);
        const menuItem = db.menu_items.find((m) => m.id === menuItemId);
        const unitPrice = Number.isFinite(Number(row?.unit_price)) ? Number(row.unit_price) : (menuItem?.price ?? 0);
        if (!Number.isFinite(qty) || qty <= 0) continue;
        nextItems.push({
          id: db.counters.nextOrderItemId++,
          menu_item_id: menuItemId,
          name: menuItem?.name ?? 'آیتم منو',
          unit_price: Math.max(0, Math.round(unitPrice)),
          quantity: qty,
          unit: (menuItem?.unit ?? 'portion') as 'portion' | 'kg',
          line_subtotal: Math.round(Math.max(0, unitPrice) * qty),
        });
      }
      if (nextItems.length > 0) {
        order.items = nextItems;
      }
    }

    if (req.body?.manual_discount !== undefined) {
      order.discount_amount = Math.max(0, Math.round(Number(req.body.manual_discount) || 0));
    }
    if (req.body?.delivery_fee !== undefined) {
      order.delivery_fee = Math.max(0, Math.round(Number(req.body.delivery_fee) || 0));
    }
    if (
      req.body?.payment_method === 'cash' ||
      req.body?.payment_method === 'pos' ||
      req.body?.payment_method === 'online' ||
      req.body?.payment_method === 'card_to_card'
    ) {
      order.payment_method = req.body.payment_method;
    }
    if (req.body?.is_snappfood !== undefined) {
      order.is_snappfood = Boolean(req.body.is_snappfood);
    }

    order.subtotal = order.items.reduce((sum, it) => sum + it.line_subtotal, 0);
    order.total_amount = Math.max(0, order.subtotal - order.discount_amount + order.delivery_fee);
    order.version += 1;

    order.status_history.push({
      from_status: order.status,
      to_status: order.status,
      reason,
      actor_user_id: req.devSession!.user_id,
      meta: {
        edit: true,
        before_totals: { total_amount: beforeTotal },
        after_totals: { total_amount: order.total_amount },
      },
      created_at: new Date().toISOString(),
    });

    recalcCustomerTotals(db, order.customer_id);
    saveDevDb(db);
    sendSuccess(res, { order: formatAdminOrder(db, order) });
  });

  router.post('/api/v1/admin/orders/:id/transitions', requireAuth('admin'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const order = db.orders.find((o) => o.id === Number(req.params.id));
    if (!order) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }
    const toStatus = req.body?.to_status;
    if (toStatus !== 'confirmed' && toStatus !== 'completed' && toStatus !== 'cancelled') {
      sendError(res, 422, 'وضعیت مقصد نامعتبر است.', 'VALIDATION_ERROR');
      return;
    }
    const prev = order.status;
    order.status = toStatus;
    if (toStatus === 'completed') {
      order.payment_status = 'paid';
      order.invoice_editable = false;
    } else if (toStatus === 'cancelled') {
      order.invoice_editable = false;
    }
    order.version += 1;
    order.status_history.push({
      from_status: prev,
      to_status: toStatus,
      reason: req.body?.reason ? String(req.body.reason) : 'تغییر وضعیت توسط مدیر',
      actor_user_id: req.devSession!.user_id,
      meta: null,
      created_at: new Date().toISOString(),
    });
    recalcCustomerTotals(db, order.customer_id);
    saveDevDb(db);
    sendSuccess(res, { order: formatAdminOrder(db, order) });
  });

  router.post('/api/v1/admin/orders/:id/void', requireAuth('admin'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const order = db.orders.find((o) => o.id === Number(req.params.id));
    if (!order) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }
    const prev = order.status;
    order.status = 'voided';
    order.invoice_editable = false;
    order.version += 1;
    order.status_history.push({
      from_status: prev,
      to_status: 'voided',
      reason: String(req.body?.reason ?? 'باطل شده توسط مدیر'),
      actor_user_id: req.devSession!.user_id,
      meta: null,
      created_at: new Date().toISOString(),
    });
    recalcCustomerTotals(db, order.customer_id);
    saveDevDb(db);
    sendSuccess(res, { order: formatAdminOrder(db, order) });
  });

  router.post('/api/v1/admin/orders/:id/invoice-sms', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const order = db.orders.find((o) => o.id === Number(req.params.id));
    if (!order) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }
    const nowIso = new Date().toISOString();
    order.invoice_sms_status = 'sent';
    order.invoice_sms_sent_at = nowIso;
    order.invoice_sms_count += 1;
    saveDevDb(db);
    sendSuccess(res, { id: order.id, status: 'sent', failure_reason: null });
  });

  // Admin SMS Campaigns
  router.get('/api/v1/admin/sms/campaigns', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const page = Math.max(1, Number(req.query.page ?? 1) || 1);
    const perPage = Math.max(1, Math.min(200, Number(req.query.per_page ?? 50) || 50));
    const list = [...db.sms_campaigns].sort((a, b) => b.id - a.id);
    const start = (page - 1) * perPage;
    sendSuccess(res, list.slice(start, start + perPage), {
      page,
      per_page: perPage,
      total: list.length,
      last_page: Math.max(1, Math.ceil(list.length / perPage)),
    });
  });

  router.post('/api/v1/admin/sms/campaigns', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const title = String(req.body?.title ?? '').trim();
    const message = String(req.body?.message ?? '').trim();
    const segment = String(req.body?.segment ?? 'all');
    const dryRun = Boolean(req.body?.dry_run);
    if (!title || !message) {
      sendError(res, 422, 'عنوان و متن پیامک الزامی است.', 'VALIDATION_ERROR');
      return;
    }

    const recipients = db.customers.filter((c) => !c.archived_at);
    const estimatedCost = recipients.length * 120; // Toman internal estimate
    const nowIso = new Date().toISOString();
    const campaignId = db.counters.nextCampaignId++;

    const campaign = {
      id: campaignId,
      title,
      message,
      segment,
      status: dryRun ? ('queued' as const) : ('completed' as const),
      scheduled_at: null,
      dry_run: dryRun,
      estimated_recipients: recipients.length,
      estimated_cost: estimatedCost,
      sent_count: dryRun ? 0 : recipients.length,
      failed_count: 0,
      cancelled_at: null,
      created_at: nowIso,
      version: 1,
    };

    if (!dryRun) {
      db.sms_campaigns.unshift(campaign);
      for (const r of recipients) {
        db.sms_messages.push({
          id: db.counters.nextMessageId++,
          sms_campaign_id: campaignId,
          normalized_phone: r.phone,
          status: 'sent',
          failure_reason: null,
          provider_message_id: `dev-sms-${campaignId}-${r.id}`,
          sent_at: nowIso,
        });
      }
      saveDevDb(db);
    }

    sendSuccess(res, campaign, undefined, 201);
  });

  router.post('/api/v1/admin/sms/campaigns/:id/cancel', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const c = db.sms_campaigns.find((row) => row.id === Number(req.params.id));
    if (!c) {
      sendError(res, 404, 'کمپین یافت نشد.', 'NOT_FOUND');
      return;
    }
    c.status = 'cancelled';
    c.cancelled_at = new Date().toISOString();
    c.version += 1;
    saveDevDb(db);
    sendSuccess(res, c);
  });

  router.get('/api/v1/admin/sms/messages', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const campaignId = req.query.campaign_id ? Number(req.query.campaign_id) : null;
    const list = campaignId
      ? db.sms_messages.filter((m) => m.sms_campaign_id === campaignId)
      : db.sms_messages;
    sendSuccess(res, list, { total: list.length });
  });

  // --- Admin Payment Links Endpoints ---
  router.get('/api/v1/admin/orders/:orderId/payment-links', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const order = db.orders.find((o) => o.id === Number(req.params.orderId));
    if (!order) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }

    const origin = getRequestOrigin(req);
    const metrics = deriveOrderPaymentMetrics(db, order);
    const links = db.payment_links
      .filter((l) => l.order_id === order.id)
      .sort((a, b) => b.id - a.id)
      .map((l) => formatAdminPaymentLinkPayload(db, l, order, origin));

    let canCreateLink = true;
    let cannotCreateReason: string | null = null;
    if (order.payment_status === 'paid' || metrics.remaining_amount <= 0) {
      canCreateLink = false;
      cannotCreateReason = 'این فاکتور قبلاً به‌طور کامل پرداخت و تسویه شده است.';
    } else if (order.status === 'cancelled' || order.status === 'voided') {
      canCreateLink = false;
      cannotCreateReason = 'برای سفارش‌های لغو یا باطل شده امکان صدور لینک پرداخت وجود ندارد.';
    }

    sendSuccess(res, {
      order_id: order.id,
      order_number: order.order_number,
      order_status: order.status,
      payment_status: order.payment_status,
      invoice_total: order.total_amount,
      paid_amount: metrics.paid_amount,
      remaining_amount: metrics.remaining_amount,
      currency: 'IRT',
      can_create_link: canCreateLink,
      cannot_create_reason: cannotCreateReason,
      links,
      attempts: metrics.attempts,
    });
  });

  router.post('/api/v1/admin/orders/:orderId/payment-links', requireAuth('admin'), (req: AuthedRequest, res) => {
    const db = getDevDb();
    const order = db.orders.find((o) => o.id === Number(req.params.orderId));
    if (!order) {
      sendError(res, 404, 'سفارش یافت نشد.', 'NOT_FOUND');
      return;
    }

    const idemKey = String(req.headers['idempotency-key'] ?? '').trim();
    const idemCacheKey = idemKey ? `admin-paylink:${order.id}:${idemKey}` : '';
    if (idemCacheKey && db.idempotency[idemCacheKey]) {
      const cached = db.idempotency[idemCacheKey];
      res.status(cached.status).json(cached.body);
      return;
    }

    const metrics = deriveOrderPaymentMetrics(db, order);
    if (order.status === 'cancelled' || order.status === 'voided') {
      sendError(res, 422, 'برای سفارش لغو یا باطل شده امکان ایجاد لینک پرداخت وجود ندارد.', 'ORDER_CANCELLED');
      return;
    }
    if (order.payment_status === 'paid' || metrics.remaining_amount <= 0) {
      sendError(res, 422, 'این فاکتور قبلاً پرداخت شده یا مانده بدهی آن صفر است.', 'ALREADY_PAID');
      return;
    }

    const rawHours = Number(req.body?.expires_in_hours ?? 24);
    const hours = Number.isFinite(rawHours) ? Math.min(720, Math.max(1, Math.round(rawHours))) : 24;
    let expiresAtIso = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
    if (typeof req.body?.expires_at === 'string' && req.body.expires_at.trim()) {
      const parsedMs = Date.parse(req.body.expires_at.trim());
      if (Number.isFinite(parsedMs) && parsedMs > Date.now()) {
        expiresAtIso = new Date(parsedMs).toISOString();
      }
    }

    const note = req.body?.note ? String(req.body.note).trim().slice(0, 250) : null;
    const sendSms = Boolean(req.body?.send_sms);
    const nowIso = new Date().toISOString();

    const rawToken = generatePaymentToken();
    const tokenHash = hashPaymentToken(rawToken);
    const linkId = db.counters.nextPaymentLinkId++;
    const link: DevPaymentLink = {
      id: linkId,
      order_id: order.id,
      order_number: order.order_number,
      token_hash: tokenHash,
      token_preview: `${rawToken.slice(0, 6)}...${rawToken.slice(-4)}`,
      dev_token: rawToken,
      status: 'active',
      // Amount ALWAYS locked from authoritative invoice remaining balance (client cannot override)
      invoice_amount_snapshot: order.total_amount,
      payable_amount: metrics.remaining_amount,
      currency: 'IRT',
      note,
      expires_at: expiresAtIso,
      created_at: nowIso,
      updated_at: nowIso,
      created_by_user_id: req.devSession!.user_id,
      disabled_at: null,
      disabled_reason: null,
      sms_sent_at: sendSms ? nowIso : null,
      sms_count: sendSms ? 1 : 0,
    };

    db.payment_links.unshift(link);

    const origin = getRequestOrigin(req);
    const formatted = formatAdminPaymentLinkPayload(db, link, order, origin);

    if (sendSms) {
      const cust = db.customers.find((c) => c.id === order.customer_id);
      if (cust) {
        db.sms_messages.push({
          id: db.counters.nextMessageId++,
          sms_campaign_id: null,
          normalized_phone: cust.phone,
          status: 'sent',
          failure_reason: null,
          provider_message_id: `dev-paylink-sms-${link.id}`,
          sent_at: nowIso,
        });
        console.info(`[dev-sms-paylink] to=${cust.phone} order=${order.order_number} url=${formatted.url}`);
      }
    }

    const responseBody = {
      success: true,
      data: {
        link: formatted,
        sms_dispatched: sendSms,
        sms_message: sendSms ? 'پیامک حاوی لینک پرداخت در محیط تست شبیه‌سازی شد.' : null,
      },
    };

    if (idemCacheKey) {
      db.idempotency[idemCacheKey] = { status: 201, body: responseBody, created_at: nowIso };
    }
    saveDevDb(db);
    res.status(201).json(responseBody);
  });

  router.post('/api/v1/admin/payment-links/:linkId/resend', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const link = db.payment_links.find((l) => l.id === Number(req.params.linkId));
    if (!link) {
      sendError(res, 404, 'لینک پرداخت یافت نشد.', 'NOT_FOUND');
      return;
    }
    const order = db.orders.find((o) => o.id === link.order_id);
    if (!order) {
      sendError(res, 404, 'سفارش مرتبط یافت نشد.', 'NOT_FOUND');
      return;
    }

    const derived = derivePaymentLinkStatus(link, order);
    if (derived !== 'active') {
      sendError(res, 422, 'فقط لینک‌های فعال قابل ارسال مجدد هستند.', 'LINK_NOT_ACTIVE');
      return;
    }

    const nowIso = new Date().toISOString();
    link.sms_sent_at = nowIso;
    link.sms_count += 1;
    link.updated_at = nowIso;

    const origin = getRequestOrigin(req);
    const formatted = formatAdminPaymentLinkPayload(db, link, order, origin);
    const cust = db.customers.find((c) => c.id === order.customer_id);
    if (cust) {
      db.sms_messages.push({
        id: db.counters.nextMessageId++,
        sms_campaign_id: null,
        normalized_phone: cust.phone,
        status: 'sent',
        failure_reason: null,
        provider_message_id: `dev-paylink-resend-${link.id}-${link.sms_count}`,
        sent_at: nowIso,
      });
      console.info(`[dev-sms-paylink-resend] to=${cust.phone} order=${order.order_number} url=${formatted.url}`);
    }

    saveDevDb(db);
    sendSuccess(res, {
      link: formatted,
      sms_status: 'sent',
      message: 'پیامک لینک پرداخت مجدداً ارسال شد (شبیه‌سازی محیط تست).',
    });
  });

  router.post('/api/v1/admin/payment-links/:linkId/disable', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const link = db.payment_links.find((l) => l.id === Number(req.params.linkId));
    if (!link) {
      sendError(res, 404, 'لینک پرداخت یافت نشد.', 'NOT_FOUND');
      return;
    }
    const order = db.orders.find((o) => o.id === link.order_id);
    if (!order) {
      sendError(res, 404, 'سفارش مرتبط یافت نشد.', 'NOT_FOUND');
      return;
    }

    const nowIso = new Date().toISOString();
    link.status = 'disabled';
    link.disabled_at = nowIso;
    link.disabled_reason = req.body?.reason ? String(req.body.reason).trim() : 'غیرفعالسازی توسط مدیر';
    link.updated_at = nowIso;

    saveDevDb(db);
    const origin = getRequestOrigin(req);
    sendSuccess(res, { link: formatAdminPaymentLinkPayload(db, link, order, origin) });
  });

  // Prelaunch operational reset
  router.post('/api/v1/admin/operations/prelaunch-reset', requireAuth('admin'), (req, res) => {
    const db = getDevDb();
    const confirmation = String(req.body?.confirmation ?? '').trim();
    const ack = Boolean(req.body?.backup_acknowledged);
    if (!ack || (confirmation.toUpperCase() !== 'RESET' && confirmation !== 'ریست')) {
      sendError(res, 422, 'عبارت تأیید یا تیک پشتیبان معتبر نیست.', 'VALIDATION_ERROR');
      return;
    }

    const deleted = {
      orders: db.orders.length,
      customers: db.customers.length,
      menu_items: db.menu_items.length,
      categories: db.categories.length,
      sms_campaigns: db.sms_campaigns.length,
    };

    db.orders = [];
    db.customers = [];
    db.addresses = [];
    db.menu_items = [];
    db.categories = [];
    db.sms_campaigns = [];
    db.sms_messages = [];
    db.payment_links = [];
    db.payments = [];
    db.payment_attempts = [];
    db.gateway_transactions = {};
    db.quotes = {};
    db.otp_challenges = {};
    db.idempotency = {};
    db.counters.nextOrderId = 1;
    db.counters.nextOrderItemId = 1;
    db.counters.nextCustomerId = 1;
    db.counters.nextAddressId = 1;
    db.counters.nextMenuItemId = 1;
    db.counters.nextCategoryId = 1;
    db.counters.nextOrderNumber = 101;
    db.counters.nextCustomerCode = 1001;
    db.counters.nextPaymentLinkId = 1;
    db.counters.nextPaymentId = 1;
    db.counters.nextPaymentAttemptId = 1;
    saveDevDb(db);

    sendSuccess(res, {
      deleted,
      retained: {
        settings: 1,
        legal_documents: db.legal_documents.length,
      },
      next_invoice_number: '101',
      next_customer_code: '1001',
    });
  });

  // --- Dev-Only Zibal Sandbox Gateway Simulator (never bundled into dist/) ---
  router.post('/api/v1/dev/zibal/simulate/:trackId', (req, res) => {
    const db = getDevDb();
    const trackId = String(req.params.trackId ?? '').trim();
    const outcome = String(req.body?.outcome ?? 'success').trim();
    const result = applyDevZibalOutcome(db, trackId, outcome);
    if (!result.ok || !result.tx) {
      sendError(res, 404, result.error || 'تراکنش درگاه یافت نشد.', 'GATEWAY_TX_NOT_FOUND');
      return;
    }

    const returnUrl = new URL(result.tx.return_url);
    returnUrl.searchParams.set('trackId', trackId);
    returnUrl.searchParams.set('success', result.redirectParams?.success ?? '0');
    returnUrl.searchParams.set('status', result.redirectParams?.status ?? '-1');

    sendSuccess(res, {
      track_id: trackId,
      already_paid: Boolean(result.alreadyPaid),
      payment_status: result.payment?.status ?? 'unknown',
      ref_number: result.payment?.ref_number ?? null,
      amount_toman: result.tx.amount_toman,
      amount_rial: result.tx.amount_rial,
      return_url: returnUrl.toString(),
    });
  });

  router.get('/dev-zibal/start/:trackId', (req, res) => {
    const db = getDevDb();
    const trackId = String(req.params.trackId ?? '').trim();
    const tx = db.gateway_transactions[trackId];
    if (!tx) {
      res.status(404).send(`<!doctype html><html lang="fa" dir="rtl"><body style="font-family:sans-serif;padding:2rem;text-align:center"><h2>تراکنش شبیه‌ساز یافت نشد</h2><p>trackId معتبر نیست.</p></body></html>`);
      return;
    }
    const order = db.orders.find((o) => o.id === tx.order_id);
    const rialFormatted = Number(tx.amount_rial).toLocaleString('fa-IR');
    const tomanFormatted = Number(tx.amount_toman).toLocaleString('fa-IR');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>شبیه‌ساز درگاه پرداخت زیبال — اتراق (محیط توسعه)</title>
  <style>
    body{font-family:Tahoma,system-ui,sans-serif;background:#f8fafc;color:#0f172a;margin:0;padding:24px;display:flex;justify-content:center;align-items:center;min-height:100vh}
    .card{background:#fff;border:1px solid #e2e8f0;border-radius:20px;max-width:480px;width:100%;padding:24px;box-shadow:0 12px 30px rgba(15,23,42,.08)}
    .badge{display:inline-block;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;font-size:12px;font-weight:700;padding:4px 10px;border-radius:10px;margin-bottom:12px}
    .box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:14px;margin:14px 0;font-size:13px}
    .row{display:flex;justify-content:space-between;margin:6px 0}
    .amount{font-size:18px;font-weight:800;color:#d32f2f}
    form{display:grid;gap:10px;margin-top:16px}
    button{cursor:pointer;border:none;border-radius:12px;padding:12px 16px;font-size:13px;font-weight:700;font-family:inherit}
    .ok{background:#059669;color:#fff}
    .fail{background:#dc2626;color:#fff}
    .cancel{background:#475569;color:#fff}
    .pending{background:#d97706;color:#fff}
    .unknown{background:#64748b;color:#fff}
    .dup{background:#0284c7;color:#fff}
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">ZIBAL SANDBOX SIMULATOR (DEV ONLY)</span>
    <h1 style="font-size:18px;margin:0 0 6px">شبیه‌ساز درگاه اینترنتی زیبال</h1>
    <p style="font-size:12px;color:#64748b;margin:0">هیچ تراکنش بانکی واقعی انجام نمی‌شود.</p>
    <div class="box">
      <div class="row"><span>پذیرنده:</span><strong>${escapeHtml(db.settings.store_name)}</strong></div>
      <div class="row"><span>شماره فاکتور:</span><strong dir="ltr">${escapeHtml(order?.order_number ?? tx.order_id)}</strong></div>
      <div class="row"><span>شناسه تراکنش (trackId):</span><strong dir="ltr">${escapeHtml(trackId)}</strong></div>
      <div class="row"><span>مبلغ ارسالی به درگاه (ریال):</span><span class="amount">${escapeHtml(rialFormatted)} ریال</span></div>
      <div class="row"><span>معادل تومانی فاکتور:</span><span>${escapeHtml(tomanFormatted)} تومان</span></div>
    </div>
    <form method="post" action="/dev-zibal/complete/${encodeURIComponent(trackId)}">
      <button class="ok" type="submit" name="outcome" value="success">پرداخت موفق (status=2)</button>
      <button class="fail" type="submit" name="outcome" value="failed">پرداخت ناموفق (status=-1)</button>
      <button class="cancel" type="submit" name="outcome" value="cancelled">انصراف کاربر در درگاه (status=3)</button>
      <button class="pending" type="submit" name="outcome" value="pending">تراکنش معلق / نیازمند استعلام مجدد (URL success=1 ولی Backend pending)</button>
      <button class="unknown" type="submit" name="outcome" value="unknown">وضعیت نامشخص / Timeout استعلام بانکی</button>
      <button class="dup" type="submit" name="outcome" value="duplicate_success">تست Callback تکراری روی پرداخت تاییدشده</button>
    </form>
  </div>
</body>
</html>`);
  });

  router.post(
    '/dev-zibal/complete/:trackId',
    express.urlencoded({ extended: false }),
    express.json(),
    (req, res) => {
      const db = getDevDb();
      const trackId = String(req.params.trackId ?? '').trim();
      const outcome = String(req.body?.outcome ?? 'failed').trim();
      const result = applyDevZibalOutcome(db, trackId, outcome);
      if (!result.ok || !result.tx) {
        res.status(404).send('Gateway transaction not found');
        return;
      }

      const returnUrl = new URL(result.tx.return_url);
      returnUrl.searchParams.set('trackId', trackId);
      returnUrl.searchParams.set('success', result.redirectParams?.success ?? '0');
      returnUrl.searchParams.set('status', result.redirectParams?.status ?? '-1');
      res.redirect(302, returnUrl.toString());
    },
  );

  return router;
}
