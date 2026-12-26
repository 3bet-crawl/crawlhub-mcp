import assert from 'node:assert/strict';
import test from 'node:test';
import { forwardJsonRpc } from '../bin/crawlhub-mcp.mjs';

test('forwardJsonRpc forwards JSON-RPC requests and attaches API key header', async () => {
  process.env.CRAWLHUB_API_KEY = 'ch_mcp_' + 'A'.repeat(40);
  let seenAuth = null;
  const fakeFetch = async (_url, init) => {
    seenAuth = init.headers.Authorization;
    return Response.json({ jsonrpc: '2.0', id: 1, result: { ok: true } });
  };
  const out = await forwardJsonRpc(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }), fakeFetch);
  assert.equal(seenAuth, 'Bearer ch_mcp_' + 'A'.repeat(40));
  assert.deepEqual(JSON.parse(out), { jsonrpc: '2.0', id: 1, result: { ok: true } });
  delete process.env.CRAWLHUB_API_KEY;
});

test('forwardJsonRpc returns null for 202 notifications', async () => {
  const fakeFetch = async () => new Response(null, { status: 202 });
  const out = await forwardJsonRpc(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }), fakeFetch);
  assert.equal(out, null);
});
