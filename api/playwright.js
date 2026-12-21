import {
  checkRateLimit,
  readJsonBody,
  sanitizeText,
  setSecurityHeaders,
  validateHttpUrl,
} from './_security.js';

export default async function handler(req, res) {
  setSecurityHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const serviceUrl = process.env.PLAYWRIGHT_SERVICE_URL?.trim();
  const serviceToken = process.env.PLAYWRIGHT_SERVICE_TOKEN?.trim();

  if (req.method === 'GET') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        ok: true,
        configured: Boolean(serviceUrl),
      })
    );
    return;
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed. Use POST.' }));
    return;
  }

  const rate = checkRateLimit(req, { limit: 10, windowMs: 60_000 });
  if (!rate.allowed) {
    res.statusCode = 429;
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: `Rate limit exceeded. Try again in ${rate.retryAfterSec}s.` }));
    return;
  }

  if (!serviceUrl) {
    res.statusCode = 501;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        configured: false,
        error:
          'External Playwright browser execution service is not configured. Set PLAYWRIGHT_SERVICE_URL (and optional PLAYWRIGHT_SERVICE_TOKEN) on the server to enable live headless browser checks.',
      })
    );
    return;
  }

  try {
    const body = await readJsonBody(req, 32_768);
    // Strict SSRF protection before forwarding any URL to a headless browser runner
    const urlCheck = validateHttpUrl(body?.websiteUrl, { blockPrivateHosts: true });
    if (!urlCheck.valid) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: urlCheck.error }));
      return;
    }

    if (!body?.authorizedConfirmed) {
      res.statusCode = 403;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: 'Explicit authorization confirmation is required before running live browser automation.',
        })
      );
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 55_000);

    const headers = { 'Content-Type': 'application/json' };
    if (serviceToken) {
      headers.Authorization = `Bearer ${serviceToken}`;
    }

    const upstream = await fetch(serviceUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        url: urlCheck.url,
        instructions: sanitizeText(body.instructions, 1500),
        checks: Array.isArray(body.checks) ? body.checks.slice(0, 12) : [],
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      res.statusCode = upstream.status;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: payload?.error || 'Playwright service execution failed.' }));
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: true, configured: true, evidence: payload }));
  } catch (err) {
    res.statusCode = err.name === 'AbortError' ? 504 : err.statusCode || 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err.message || 'Playwright execution proxy error.' }));
  }
}
