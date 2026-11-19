import http from 'http';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { createDevApiRouter } from './server/devApi';
import { MEDIA_DIR } from './server/devStore';

dotenv.config({ path: '.env.local', override: false });
dotenv.config({ path: '.env', override: false });

const PORT = 3000;
const HOST = '0.0.0.0';
const PROXY_TARGET = (process.env.VITE_DEV_API_PROXY ?? '').replace(/\/$/, '');

async function forwardProxyRequest(req: Request, res: Response, targetBase: string): Promise<void> {
  const targetUrl = `${targetBase}${req.originalUrl}`;
  const targetOrigin = new URL(targetBase).origin;
  const headers = new Headers();
  for (const [key, val] of Object.entries(req.headers)) {
    if (!val) continue;
    const lower = key.toLowerCase();
    if (lower === 'host' || lower === 'connection' || lower === 'content-length') continue;
    if (lower === 'origin') {
      headers.set('origin', targetOrigin);
      continue;
    }
    if (lower === 'referer') {
      const rawRef = Array.isArray(val) ? val[0] : val;
      try {
        const refUrl = new URL(rawRef);
        headers.set('referer', `${targetOrigin}${refUrl.pathname}${refUrl.search}`);
      } catch {
        headers.set('referer', targetOrigin);
      }
      continue;
    }
    if (Array.isArray(val)) {
      for (const item of val) headers.append(key, item);
    } else {
      headers.set(key, val);
    }
  }

  let body: BodyInit | undefined;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    if (chunks.length > 0) {
      body = Buffer.concat(chunks);
    }
  }

  const upstream = await fetch(targetUrl, {
    method: req.method,
    headers,
    body,
    redirect: 'manual',
  });

  res.status(upstream.status);
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (
      lower === 'content-encoding' ||
      lower === 'transfer-encoding' ||
      lower === 'content-length' ||
      lower === 'set-cookie'
    ) {
      return;
    }
    res.setHeader(key, value);
  });

  const getSetCookie = (upstream.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  if (typeof getSetCookie === 'function') {
    const cookies = getSetCookie.call(upstream.headers).map((cookie) =>
      cookie
        .replace(/;\s*Domain=[^;]+/gi, '')
        .replace(/;\s*Secure/gi, '')
        .replace(/;\s*SameSite=None/gi, '; SameSite=Lax')
        .replace(/;\s*Partitioned/gi, ''),
    );
    if (cookies.length > 0) {
      res.setHeader('Set-Cookie', cookies);
    }
  }

  if (upstream.status === 204 || upstream.status === 304) {
    res.end();
    return;
  }

  const buf = Buffer.from(await upstream.arrayBuffer());
  res.send(buf);
}

const NOOP_VITE_CLIENT_SHIM = `
const sheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
const cspNonce = "document" in globalThis ? document.querySelector("meta[property=csp-nonce]")?.nonce : undefined;
let lastInsertedStyle;
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (cspNonce) style.setAttribute("nonce", cspNonce);
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
export class ErrorOverlay extends HTMLElement {}
`.trim();

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  const httpServer = http.createServer(app);
  const isCloudRun = Boolean(process.env.K_SERVICE || process.env.CLOUD_RUN_TIMEOUT_SECONDS);
  const hmrDisabled = process.env.DISABLE_HMR === 'true' || isCloudRun;

  if (PROXY_TARGET) {
    app.use(['/api', '/sanctum', '/storage'], (req, res) => {
      void forwardProxyRequest(req, res, PROXY_TARGET).catch((err) => {
        res.status(502).json({
          success: false,
          message: err instanceof Error ? err.message : 'خطا در اتصال به سرور مقصد.',
          code: 'PROXY_ERROR',
        });
      });
    });
  } else {
    app.use('/dev-media', express.static(MEDIA_DIR));
    app.use(createDevApiRouter());
  }

  if (hmrDisabled) {
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript; charset=utf-8').send(NOOP_VITE_CLIENT_SHIM);
    });
  }

  const vite = await createViteServer({
    server: {
      middlewareMode: true,
      hmr: hmrDisabled ? false : { server: httpServer },
      watch: hmrDisabled ? null : { ignored: ['**/.data/**', '**/dist/**'] },
    },
    appType: 'spa',
  });
  app.use(vite.middlewares);

  httpServer.listen(PORT, HOST, () => {
    const modeLabel = PROXY_TARGET ? `proxy -> ${PROXY_TARGET}` : 'persistent-local-store (.data/dev-db.json)';
    const hmrLabel = hmrDisabled ? 'hmr:disabled' : 'hmr:ws';
    console.info(`[otragh-dev] Listening on http://${HOST}:${PORT} (${modeLabel}, ${hmrLabel})`);
    if (!PROXY_TARGET && (!process.env.DEV_ADMIN_USERNAME?.trim() || !process.env.DEV_ADMIN_PASSWORD?.trim())) {
      console.info(
        '[otragh-dev] DEV_ADMIN_USERNAME / DEV_ADMIN_PASSWORD not set in .env.local — using default local store admin credentials.',
      );
    }
  });
}

void startServer();
