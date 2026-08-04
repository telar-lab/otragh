const UPSTREAM_TIMEOUT_MS = 15_000;
const GATEWAY_METHODS = new Set(['sendVerificationMessage', 'checkSendAbility']);

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function authorized(req) {
  const secret = process.env.RELAY_SECRET || '';
  if (!secret) {
    return false;
  }
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return Boolean(match && match[1] === secret);
}

function routeInfo(req) {
  const url = new URL(req.url || '/', 'http://localhost');
  return {
    route: url.searchParams.get('route') || '',
    method: url.searchParams.get('method') || '',
  };
}

async function forward(url, init) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const text = await response.text();
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      body = { ok: false, error: 'Upstream returned non-JSON', raw: text.slice(0, 200) };
    }
    return { status: response.status, body };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return json(res, 405, { ok: false, error: 'Method not allowed' });
  }

  if (!process.env.RELAY_SECRET) {
    return json(res, 500, { ok: false, error: 'RELAY_SECRET is not configured' });
  }

  if (!authorized(req)) {
    return json(res, 401, { ok: false, error: 'Unauthorized' });
  }

  let payload;
  try {
    payload = await readBody(req);
  } catch {
    return json(res, 400, { ok: false, error: 'Invalid JSON body' });
  }

  const { route, method } = routeInfo(req);

  try {
    if (route === 'bot_sendMessage') {
      const botToken = typeof payload.bot_token === 'string' ? payload.bot_token.trim() : '';
      const chatId = payload.chat_id;
      const text = payload.text;
      if (!botToken || chatId === undefined || chatId === null || typeof text !== 'string') {
        return json(res, 400, { ok: false, error: 'bot_token, chat_id, and text are required' });
      }
      const upstream = await forward(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text }),
      });
      return json(res, upstream.status, upstream.body);
    }

    if (route === 'gateway') {
      if (!GATEWAY_METHODS.has(method)) {
        return json(res, 404, { ok: false, error: 'Gateway method not allowlisted' });
      }
      const accessToken = typeof payload.access_token === 'string' ? payload.access_token.trim() : '';
      if (!accessToken) {
        return json(res, 400, { ok: false, error: 'access_token is required' });
      }
      const { access_token: _omit, ...telegramFields } = payload;
      const upstream = await forward(`https://gatewayapi.telegram.org/${method}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(telegramFields),
      });
      return json(res, upstream.status, upstream.body);
    }

    return json(res, 404, { ok: false, error: 'Not found' });
  } catch (err) {
    const aborted = err && (err.name === 'AbortError' || err.code === 'ABORT_ERR');
    return json(res, 502, {
      ok: false,
      error: aborted ? 'Upstream timeout' : 'Upstream request failed',
    });
  }
};
