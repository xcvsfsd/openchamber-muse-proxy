// plugin service：只在 OpenChamber 主机上跑，代理 qw-gateway 的管理 API。
// 面板永远不直接连 3001；3001 已改为只监听 127.0.0.1，局域网客户端只能走 OpenChamber。
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFileSync } from 'node:fs';

const port = Number(process.env.OPENCHAMBER_SERVICE_PORT);
const token = process.env.OPENCHAMBER_SERVICE_TOKEN ?? '';
if (!port || !token) {
  console.error('OPENCHAMBER_SERVICE_PORT and OPENCHAMBER_SERVICE_TOKEN are required');
  process.exit(1);
}

// 网关端口以 ~/.config/qw-gateway/env 为准；连不上就退回 3001。
const readGatewayBase = () => {
  let gatewayPort = 3001;
  try {
    const home = process.env.HOME || os.homedir();
    const raw = readFileSync(path.join(home, '.config', 'qw-gateway', 'env'), 'utf8');
    for (const line of raw.split('\n')) {
      const m = line.match(/^\s*PORT\s*=\s*(\d+)\s*$/);
      if (m) gatewayPort = Number(m[1]);
    }
  } catch {
    /* 用默认值 */
  }
  return `http://127.0.0.1:${gatewayPort}`;
};
const GW = readGatewayBase();

const json = (res, status, value) => {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
};

const readBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > 256 * 1024) {
        reject(new Error('body too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });

async function fetchGateway(pathname, method, body, timeoutMs = 15000) {
  const r = await fetch(`${GW}${pathname}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body,
    signal: AbortSignal.timeout(timeoutMs),
  });
  return { status: r.status, text: await r.text() };
}

const getJson = async (pathname, timeoutMs = 6000) => {
  const r = await fetchGateway(pathname, 'GET', undefined, timeoutMs);
  return JSON.parse(r.text);
};

const pickAccount = (a) => ({
  id: a.id,
  name: a.name,
  uid: a.uid,
  email: a.email,
  status: a.status,
  quota: a.quota,
  creditCnyPerUnit: a.creditCnyPerUnit,
  quotaCny: a.quotaCny,
  lastRefresh: a.lastRefresh,
});

async function overview() {
  try {
    const [state, go, proxy] = await Promise.all([
      getJson('/admin/api/state'),
      getJson('/admin/api/go'),
      getJson('/admin/api/proxy'),
    ]);
    return {
      ok: true,
      at: Date.now(),
      state: {
        backend: state.backend,
        primaryId: state.primaryId,
        manualPrimary: state.manualPrimary,
        manualPrimaryId: state.manualPrimaryId,
        manualPrimaryStatus: state.manualPrimaryStatus,
        cooling: state.cooling,
        accounts: Array.isArray(state.accounts) ? state.accounts.map(pickAccount) : [],
      },
      go: {
        ok: go.ok,
        error: go.error,
        keyHint: go.keyHint,
        windows: go.windows,
        cachedAt: go.cachedAt,
        stale: go.stale,
      },
      node: {
        ok: proxy.ok,
        error: proxy.error,
        node: proxy.node,
        nodeBlocked: proxy.nodeBlocked,
        proxy: proxy.proxy,
        ctl: proxy.ctl,
        base: proxy.base,
      },
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: `连不上 qw-gateway（${GW}）：${msg}` };
  }
}

// 面板 → /gw?path=/admin/api/...：只放行管理 API，POST 原样转发。
const ALLOW = new Set([
  '/admin/api/state',
  '/admin/api/go',
  '/admin/api/proxy',
  '/admin/api/account/refresh',
  '/admin/api/account/primary',
  '/admin/api/account/delete',
  '/admin/api/quota/refresh-all',
  '/admin/api/backend/switch',
  '/admin/api/proxy/action',
  '/admin/api/secrets/set',
  '/admin/api/login/start',
  '/admin/api/login/poll',
]);

const server = http.createServer(async (req, res) => {
  const auth = req.headers.authorization || '';
  if (auth !== `Bearer ${token}`) {
    json(res, 401, { error: 'unauthorized' });
    return;
  }
  const url = new URL(req.url || '/', 'http://127.0.0.1');

  if (url.pathname === '/health') {
    json(res, 200, { ok: true });
    return;
  }

  if (url.pathname === '/overview' && req.method === 'GET') {
    json(res, 200, await overview());
    return;
  }

  if (url.pathname === '/gw') {
    const pathname = url.searchParams.get('path') || '';
    const base = pathname.split('?')[0];
    if (!ALLOW.has(base)) {
      json(res, 400, { error: `不允许的接口：${base}` });
      return;
    }
    const method = req.method === 'POST' ? 'POST' : 'GET';
    // 刷新全部额度、换线、反代都要真打上游，给足时间
    const timeout =
      base === '/admin/api/quota/refresh-all' || base === '/admin/api/account/pick-richest' ? 180000 : 90000;
    let body;
    if (method === 'POST') {
      try {
        body = await readBody(req);
      } catch {
        json(res, 413, { error: '请求体过大' });
        return;
      }
    }
    try {
      const r = await fetchGateway(pathname, method, body, timeout);
      res.writeHead(r.status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(r.text);
    } catch (e) {
      json(res, 502, { error: e instanceof Error ? e.message : String(e) });
    }
    return;
  }

  json(res, 404, { error: 'not found' });
});

server.listen(port, '127.0.0.1');