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
  const headers = new Headers();
  for (const [key, val] of Object.entries(req.headers)) {
    if (!val) continue;
    const lower = key.toLowerCase();
    if (lower === 'host' || lower === 'connection' || lower === 'content-length') continue;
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
    if (lower === 'content-encoding' || lower === 'transfer-encoding') return;
    if (lower === 'set-cookie') return;
    res.setHeader(key, value);
  });

  const getSetCookie = (upstream.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  if (typeof getSetCookie === 'function') {
    const cookies = getSetCookie.call(upstream.headers).map((cookie) =>
      cookie.replace(/;\s*Domain=[^;]+/gi, '').replace(/;\s*Secure/gi, ''),
    );
    if (cookies.length > 0) {
      res.setHeader('Set-Cookie', cookies);
    }
  }

  const buf = Buffer.from(await upstream.arrayBuffer());
  res.send(buf);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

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

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);

  app.listen(PORT, HOST, () => {
    const modeLabel = PROXY_TARGET ? `proxy -> ${PROXY_TARGET}` : 'persistent-local-store (.data/dev-db.json)';
    console.info(`[otragh-dev] Listening on http://${HOST}:${PORT} (${modeLabel})`);
  });
}

void startServer();
