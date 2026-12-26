#!/usr/bin/env node
// CrawlHub MCP stdio-to-Streamable-HTTP bridge.
// Connects stdio MCP clients (Claude Desktop, custom runners) to https://crawlhub.ai/mcp.
// Zero external dependencies (requires Node.js 18+).
//
// Auth options (set via environment variables):
//   1. CRAWLHUB_API_KEY=ch_mcp_... (recommended; create in https://crawlhub.ai/dashboard/#keys)
//   2. CRAWLHUB_EMAIL + CRAWLHUB_PASSWORD (auto-refreshes a Supabase session JWT locally)
//   3. None (public tools work without authentication)

import { createInterface } from 'node:readline';

const MCP_URL = (process.env.CRAWLHUB_MCP_URL || 'https://crawlhub.ai/mcp').trim();
const SUPABASE_URL = 'https://ylxhsecfugzkcuzjerdr.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_8ZUfDLkXJ8uX3dOKf3Skkw_EXKOoSD-';

let cachedJwt = null;
let cachedRefreshToken = null;
let jwtExpiresAt = 0;

async function fetchPublicKey() {
  try {
    const res = await fetch('https://crawlhub.ai/auth/config.js', { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return SUPABASE_PUBLISHABLE_KEY;
    const text = await res.text();
    const match = text.match(/SUPABASE_PUBLISHABLE_KEY\s*=\s*['"]([^'"]+)['"]/);
    return match ? match[1] : SUPABASE_PUBLISHABLE_KEY;
  } catch {
    return SUPABASE_PUBLISHABLE_KEY;
  }
}

let resolvedPubKey = null;

async function getBearerHeader() {
  const apiKey = (process.env.CRAWLHUB_API_KEY || '').trim();
  if (apiKey) return `Bearer ${apiKey}`;

  const email = (process.env.CRAWLHUB_EMAIL || '').trim();
  const password = process.env.CRAWLHUB_PASSWORD || '';
  if (!email || !password) return null;

  const now = Date.now();
  if (cachedJwt && now < jwtExpiresAt - 60000) {
    return `Bearer ${cachedJwt}`;
  }

  if (!resolvedPubKey) resolvedPubKey = await fetchPublicKey();

  if (cachedRefreshToken) {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: { apikey: resolvedPubKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: cachedRefreshToken }),
      signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    if (r?.ok) {
      const data = await r.json();
      if (data?.access_token) {
        cachedJwt = data.access_token;
        cachedRefreshToken = data.refresh_token || cachedRefreshToken;
        jwtExpiresAt = now + (Number(data.expires_in) || 3600) * 1000;
        return `Bearer ${cachedJwt}`;
      }
    }
  }

  const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: resolvedPubKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) {
    throw new Error(`CrawlHub sign-in failed (HTTP ${r.status}). Check CRAWLHUB_EMAIL and CRAWLHUB_PASSWORD or use CRAWLHUB_API_KEY.`);
  }
  const data = await r.json();
  cachedJwt = data.access_token;
  cachedRefreshToken = data.refresh_token || null;
  jwtExpiresAt = now + (Number(data.expires_in) || 3600) * 1000;
  return `Bearer ${cachedJwt}`;
}

export async function forwardJsonRpc(rawLine, fetchFn = fetch) {
  let msg;
  try {
    msg = JSON.parse(rawLine);
  } catch {
    return JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
  }

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'User-Agent': 'crawlhub-mcp-stdio/1.0.0',
  };
  try {
    const auth = await getBearerHeader();
    if (auth) headers.Authorization = auth;
  } catch (err) {
    if (msg && Object.prototype.hasOwnProperty.call(msg, 'id')) {
      return JSON.stringify({
        jsonrpc: '2.0',
        id: msg.id,
        error: { code: -32001, message: err instanceof Error ? err.message : 'Authentication failed' },
      });
    }
    return null;
  }

  const res = await fetchFn(MCP_URL, {
    method: 'POST',
    headers,
    body: rawLine,
    signal: AbortSignal.timeout(55000),
  });

  if (res.status === 202 || res.status === 204) return null;
  const text = await res.text();
  if (!text.trim()) return null;
  return text.trim();
}

function main() {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  let chain = Promise.resolve();

  rl.on('line', line => {
    const trimmed = line.trim();
    if (!trimmed) return;
    chain = chain
      .then(async () => {
        const out = await forwardJsonRpc(trimmed);
        if (out) process.stdout.write(out + '\n');
      })
      .catch(err => {
        process.stderr.write(`[crawlhub-mcp] ${err instanceof Error ? err.message : String(err)}\n`);
        try {
          const parsed = JSON.parse(trimmed);
          if (parsed && Object.prototype.hasOwnProperty.call(parsed, 'id')) {
            process.stdout.write(JSON.stringify({
              jsonrpc: '2.0',
              id: parsed.id,
              error: { code: -32603, message: err instanceof Error ? err.message : 'Upstream MCP request failed' },
            }) + '\n');
          }
        } catch {}
      });
  });

  rl.on('close', () => {
    chain.finally(() => process.exit(0));
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
