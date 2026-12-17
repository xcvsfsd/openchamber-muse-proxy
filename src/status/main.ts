// 网络代理状态区：展示 qw-gateway 的左栏内容（节点 / 千问账号），并保留切换到 opencode 线路的按钮。
// 只做状态区：顶部节点操作按钮、管理弹框、反代按钮都不迁移；行内保留刷新/删除/切主力/切线路。
// 数据经插件 host service 读 127.0.0.1:3001（只读 + 账号刷新/删除/切主力 + 切线路）。
import { connectHost } from '@openchamber/sdk';
import { applyHostReady } from '@openchamber/sdk/ui';

type Quota = { remaining?: number; used?: number; total?: number };
type Account = {
  id: string;
  name?: string;
  uid?: string;
  email?: string;
  status?: string;
  quota?: Quota;
  creditCnyPerUnit?: number;
  lastRefresh?: number;
};
type StateData = {
  backend?: string;
  primaryId?: string | null;
  manualPrimary?: boolean;
  manualPrimaryId?: string | null;
  manualPrimaryStatus?: string | null;
  cooling?: { account?: string; model?: string; waitSec?: number }[];
  accounts?: Account[];
};
type NodeData = {
  ok?: boolean;
  error?: string;
  node?: string;
  nodeBlocked?: boolean;
  proxy?: string;
  ctl?: string;
  base?: string;
};
type Overview = { ok: boolean; error?: string; at?: number; state?: StateData; node?: NodeData };

const host = connectHost();

// 标题栏控件回调必须同步注册；「↻」= 刷新全部账号余额（真打上游）
let refreshing = false;
host.onStatusControl((e) => {
  if (e.id === 'refresh') void refreshAll();
});

const root = document.querySelector<HTMLElement>('#root');
if (!root) throw new Error('Missing #root');

const ACC_PALETTE = ['#4d9fff', '#ffa51f', '#37d67a', '#ff5fd2', '#ffe14d', '#2ee6d6', '#b78cff', '#ff5757'];

let state: StateData = {};
let node: NodeData = {};
let lastPollError = '';
let booted = false;
let polling = false;
let reloadQueued = false;
let pendingDeleteId = '';
let pendingDeleteTimer = 0;

const $ = <T extends HTMLElement = HTMLElement>(sel: string): T | null => document.querySelector<T>(sel);
const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const fmt = (n: unknown): string => Number(n || 0).toLocaleString('zh-CN');
const qfmt = (n: unknown): string => {
  const v = Number(n || 0);
  return v >= 100 ? fmt(Math.round(v)) : v.toFixed(2);
};
const hms = (d: Date): string =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
const fmtLast = (ts?: number): string => {
  if (!ts) return '—';
  const d = new Date(ts);
  const n = new Date();
  const t = hms(d);
  return d.toDateString() === n.toDateString() ? t : `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${t}`;
};
const accKey = (a: Account): string => String(a.email || a.uid || a.id || '');
const shortAccName = (a: Account): string => {
  const raw = String(a.name || '').trim();
  if (raw && !/^phone_/i.test(raw)) {
    if (/^\d{4}$/.test(raw)) return raw;
    const w = raw.split(/\s+/)[0];
    return w.length > 8 ? w.slice(0, 8) : w;
  }
  const m = String(a.email || '').match(/^phone_([0-9a-f-]{8})/i);
  if (m) return `账号 ${m[1].slice(0, 8)}`;
  return String(a.email || a.uid || a.id || '').slice(0, 8) || '—';
};
const accLabel = (a: Account): string => `千问-${shortAccName(a)}`;

// 账号颜色：同一帧内按第一次出现分配，切换主力/重排都不变色。
const ACC_COLOR = new Map<string, string>();
const colorOf = (a: Account): string => {
  const k = accKey(a);
  const hit = ACC_COLOR.get(k);
  if (hit) return hit;
  let i = 0;
  const used = new Set(ACC_COLOR.values());
  while (used.has(ACC_PALETTE[i % ACC_PALETTE.length]) && i < ACC_PALETTE.length) i += 1;
  const c = ACC_PALETTE[i % ACC_PALETTE.length];
  ACC_COLOR.set(k, c);
  return c;
};

async function svc(method: 'GET' | 'POST', path: string, body?: unknown): Promise<{ status: number; body: string }> {
  return host.serviceRequest({ method, path, body: body === undefined ? undefined : JSON.stringify(body) });
}

async function readJson<T>(r: { status: number; body: string }): Promise<T> {
  let data: unknown = null;
  try {
    data = JSON.parse(r.body);
  } catch {
    throw new Error(`服务返回了非 JSON（HTTP ${r.status}）`);
  }
  if (r.status < 200 || r.status >= 300) {
    const e = data as { error?: string } | null;
    throw new Error(e?.error || `HTTP ${r.status}`);
  }
  return data as T;
}

async function gw<T>(path: string, body?: unknown): Promise<T> {
  const method = body === undefined ? 'GET' : 'POST';
  const r = await svc(method, `/gw?path=${encodeURIComponent(path)}`, body);
  return readJson<T>(r);
}

function toast(text: string, tone: 'ok' | 'bad' = 'ok'): void {
  const el = $('#toast');
  if (!el) return;
  el.textContent = text;
  el.className = `show ${tone}`;
  window.setTimeout(() => {
    el.className = '';
  }, tone === 'bad' ? 5000 : 2600);
}

function banner(text: string): void {
  const el = $('#banner');
  if (!el) return;
  if (!text) {
    el.hidden = true;
    el.textContent = '';
    return;
  }
  el.hidden = false;
  el.textContent = text;
}

root.innerHTML = `
<style>
:root{color-scheme:dark}
body{margin:0;font:12.5px/1.45 var(--oc-font,system-ui,sans-serif);background:transparent;color:var(--oc-fg,inherit)}
#root{padding:2px 4px 0;display:flex;flex-direction:column}
#banner{background:#3a2220;border:1px solid #7d3a35;color:#efa49a;border-radius:6px;padding:4px 7px;font-size:11px;line-height:1.4;margin-bottom:3px}
#banner[hidden]{display:none}
#root button{font:inherit;padding:1px 7px;font-size:11px;line-height:1.5;border-radius:6px;border:1px solid var(--oc-border,#3d392f);background:var(--oc-elevated,#2a2721);color:var(--oc-fg,inherit);cursor:pointer;white-space:nowrap;text-decoration:none}
#root button:hover{border-color:var(--oc-muted,#6b6250)}
#root button:disabled{opacity:.5;cursor:wait}
#root button.dan{color:#e08a80}
#root button[hidden]{display:none}
#nodeRow{display:flex;flex-direction:column;gap:4px;font-size:12.5px;line-height:1.5;padding:1px 0 2px;min-width:0}
#nodeRow .nline{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#nodeRow .nbtns{display:flex;gap:4px;flex-wrap:wrap}
.lsep{border:none;border-top:1px solid var(--oc-border,#2e2b25);margin:4px 0}
.lacc{padding:3px 0}
.lacc + .lacc{border-top:1px dashed var(--oc-border,#2e2b25)}
.l1{display:flex;align-items:center;gap:5px;font-size:13px;min-width:0;flex-wrap:wrap}
.lname{font-weight:700;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:5px;flex:0 0 auto;max-width:100%;overflow:hidden}
.lname>span:last-child{overflow:hidden;text-overflow:ellipsis}
.lname:hover{color:#e8a87c}
.adot{display:inline-block;width:7px;height:7px;border-radius:50%;flex:none}
.l2{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--oc-muted,#9a9484);margin-top:1px;min-width:0;white-space:nowrap}
.l2 .ops{margin-left:auto;display:flex;gap:4px;flex:none}
.l2 b{color:var(--oc-fg,inherit);font-variant-numeric:tabular-nums;font-weight:700}
.lacc.dead .lname{color:#8a8478}
.tag{display:inline-block;padding:0 5px;border-radius:9px;font-size:10.5px;line-height:1.6;background:var(--oc-hover,#2e2b25);color:var(--oc-muted,#9a9484);flex:none}
.tag.ok{background:#1d3325;color:#6fca8f}
.tag.bad{background:#3a2220;color:#e08a80}
.tag.warn{background:#3a3320;color:#e6c07b}
.empty{color:var(--oc-muted,#6b6558);padding:4px 0;font-size:11.5px}
.foot{display:flex;align-items:center;gap:6px;margin-top:4px;padding:2px 0 1px;font-size:11px;color:var(--oc-muted,#9a9484)}
.foot[hidden]{display:none}
.rtime{font-size:10.5px;font-weight:400;color:var(--oc-muted,#9a9484);font-variant-numeric:tabular-nums;white-space:nowrap}
.l1 .rtime{margin-left:auto}
.l1 .ops .rtime{margin-left:0}
#toast{position:fixed;left:6px;right:6px;bottom:6px;z-index:40;background:var(--oc-elevated,#222);border:1px solid var(--oc-border,#4a4436);border-radius:7px;padding:5px 9px;font-size:11px;line-height:1.4;box-shadow:0 4px 16px #0008;opacity:0;transform:translateY(6px);pointer-events:none;transition:opacity .15s,transform .15s;max-height:50%;overflow:auto}
#toast.show{opacity:1;transform:none}
#toast.bad{border-color:#7d3a35;color:#efa49a}
</style>
<div id="banner" hidden></div>
<div id="nodeRow">加载中…</div>
<hr class="lsep" />
<div id="accList"><div class="empty">加载中…</div></div>
<hr class="lsep" />
<div id="goRows"><div class="empty">加载中…</div></div>
<div class="foot" id="foot" hidden><button id="allRefresh" hidden title="刷新全部千问账号余额">刷新全部</button></div>
<div id="toast"></div>
`;

function fitHeight(): void {
  const el = document.querySelector<HTMLElement>('#root');
  if (!el) return;
  const h = Math.ceil(el.getBoundingClientRect().height);
  if (h > 0) void host.setHeight(h).catch(() => undefined);
}

// 标题栏「↻」；不支持 statusControls 的老宿主退回区内「刷新全部」
let headerControls = false;
async function publishControls(): Promise<void> {
  try {
    await host.setStatusControls([
      { kind: 'button', id: 'refresh', label: refreshing ? '↻…' : '↻', disabled: refreshing },
    ]);
    headerControls = true;
    const foot = $('#foot');
    if (foot) foot.hidden = true;
  } catch {
    headerControls = false;
    const foot = $('#foot');
    if (foot) foot.hidden = false;
    const b = $('#allRefresh') as HTMLButtonElement | null;
    if (b) {
      b.hidden = false;
      b.disabled = refreshing;
      b.textContent = refreshing ? '刷新中…' : '刷新全部';
    }
  }
}

// ---------- 渲染 ----------
let lastNodeSig = '';
function renderNode(): void {
  const box = $('#nodeRow');
  if (!box) return;
  const ok = node.ok !== false;
  const name = (node.node || '—') + (node.nodeBlocked ? '（已禁用）' : '');
  const sig = JSON.stringify([ok, name, node.error]);
  if (sig === lastNodeSig) return;
  lastNodeSig = sig;
  const line = ok
    ? `<div class="nline" title="${esc(name)}">节点【${esc(name)}】</div>`
    : `<div class="nline" title="${esc(node.error || '8788 无响应')}">节点【<span style="color:#e08a80">不可达</span>】</div>`;
  box.innerHTML = `${line}
    <div class="nbtns">
      <button class="sm" data-a="line" title="测速并切到最快节点">换线</button>
      <button class="sm" data-a="restart" title="重新加载代理配置">重启</button>
      <button class="sm" data-a="quota" title="真打上游，刷新全部千问账号额度">刷新额度</button>
      <button class="sm" data-a="manage" title="打开网络代理管理面板">管理</button>
    </div>`;
  const bind = (a: string, fn: (btn: HTMLButtonElement) => void): void => {
    box.querySelector<HTMLButtonElement>(`[data-a="${a}"]`)?.addEventListener('click', (e) => fn(e.currentTarget as HTMLButtonElement));
  };
  bind('line', (b) => void proxyAct('speedtest', b));
  bind('restart', (b) => void proxyAct('restart', b));
  bind('quota', (b) => void refreshQuotaAll(b));
  bind('manage', () => void openManage());
}

async function proxyAct(op: 'speedtest' | 'restart', btn: HTMLButtonElement): Promise<void> {
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = op === 'speedtest' ? '测速中…' : '重启中…';
  try {
    const r = await gw<{ ok?: boolean; message?: string; error?: string }>('/admin/api/proxy/action', { op });
    if (r.ok === false) throw new Error(r.error || '操作失败');
    toast(r.message || '完成');
    await load();
  } catch (e) {
    toast(`${op === 'speedtest' ? '换线' : '重启'}失败：${(e as Error).message}`, 'bad');
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}

async function refreshQuotaAll(btn: HTMLButtonElement): Promise<void> {
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = '刷新中…';
  try {
    const r = await gw<{ ok?: boolean; results?: { ok?: boolean }[]; error?: string }>('/admin/api/quota/refresh-all', {});
    if (r.ok === false) throw new Error(r.error || '刷新失败');
    const okN = (r.results || []).filter((x) => x.ok).length;
    toast(`额度已刷新（${okN}/${(r.results || []).length}）`);
    await load();
  } catch (e) {
    toast(`刷新额度失败：${(e as Error).message}`, 'bad');
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}

function openManage(): void {
  void host.openSurface('plugin:muse-proxy').catch((e) => {
    toast(`打开管理面板失败：${(e as Error).message || '请从右侧栏打开'}`, 'bad');
  });
}

let lastAccSig = '';
function renderAccounts(): void {
  const box = $('#accList');
  if (!box) return;
  const accs = state.accounts || [];
  const backend = state.backend || 'qwenwork';
  const primaryId = state.primaryId;
  const cool = new Map<string, { model?: string; waitSec?: number }>();
  for (const c of state.cooling || []) if (c.account) cool.set(String(c.account), c);
  const sig = JSON.stringify([
    backend,
    primaryId,
    accs.map((a) => [a.id, a.name, a.status, a.quota?.remaining, a.quota?.used]),
    [...cool.entries()],
  ]);
  if (sig === lastAccSig) return;
  lastAccSig = sig;
  if (pendingDeleteId) {
    pendingDeleteId = '';
    window.clearTimeout(pendingDeleteTimer);
  }
  if (!accs.length) {
    box.innerHTML = '<div class="empty">还没有账号</div>';
    return;
  }
  const qwOn = backend === 'qwenwork';
  box.innerHTML = accs
    .map((a) => {
      const isP = qwOn && a.id === primaryId;
      const dead = a.status === 'quota_exhausted' || a.status === 'quota_low';
      const nm = accLabel(a);
      const col = colorOf(a);
      const c = cool.get(nm) || cool.get(String(a.name || ''));
      const tags = [
        isP ? '<span class="tag ok">使用中</span>' : '',
        a.status === 'quota_low' ? '<span class="tag warn">需补额</span>' : '',
        a.status === 'quota_exhausted' ? '<span class="tag bad">额度用尽</span>' : '',
        c ? `<span class="tag warn" title="${esc(c.model || '')} 被上游限流，${c.waitSec || 0} 秒后恢复">限流 ${c.waitSec || 0}s</span>` : '',
      ].join('');
      const lastText = a.lastRefresh ? fmtLast(a.lastRefresh) : '—';
      return `<div class="lacc${dead ? ' dead' : ''}" data-id="${esc(a.id)}">
        <div class="l1">
          <span class="lname" title="点击切换主力${isP ? '（当前使用中，再点恢复自动）' : ''}">
            <span class="adot" style="background:${col}"></span><span style="color:${col}">${esc(nm)}</span>
          </span>${tags}<span class="rtime" title="该号上次刷新余额 ${esc(lastText)}">上次刷新 ${esc(lastText)}</span>
        </div>
        <div class="l2">
          <span>剩余 <b style="color:${col}">${qfmt(a.quota?.remaining ?? 0)}</b></span>
          <span>今日已用 <b>${qfmt(a.quota?.used ?? 0)}</b></span>
          <span class="ops"><button class="sm" data-a="acc-refresh" title="查一次该号余额（打上游）">刷新</button><button class="sm dan" data-a="acc-del">删除</button></span>
        </div>
      </div>`;
    })
    .join('');
  for (const row of box.querySelectorAll<HTMLElement>('.lacc')) {
    const id = row.dataset.id || '';
    const acc = accs.find((x) => x.id === id);
    if (!acc) continue;
    row.querySelector<HTMLElement>('.lname')?.addEventListener('click', () => void setPrimary(acc));
    row.querySelector<HTMLButtonElement>('[data-a="acc-refresh"]')?.addEventListener('click', (e) => void refreshAccount(acc, e.currentTarget as HTMLButtonElement));
    row.querySelector<HTMLButtonElement>('[data-a="acc-del"]')?.addEventListener('click', (e) => requestDelete(acc, e.currentTarget as HTMLButtonElement));
  }
}

async function setPrimary(a: Account): Promise<void> {
  const isP = (state.backend || 'qwenwork') === 'qwenwork' && a.id === state.primaryId;
  try {
    const r = await gw<{ ok?: boolean; error?: string }>('/admin/api/account/primary', isP ? {} : { id: a.id });
    if (r.ok === false) throw new Error(r.error || '切换失败');
    toast(isP ? '已恢复自动顺序' : `已切换到 ${accLabel(a)}`);
    await load();
  } catch (e) {
    toast(`切换主力失败：${(e as Error).message}`, 'bad');
  }
}

async function refreshAccount(a: Account, btn: HTMLButtonElement): Promise<void> {
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = '刷新中…';
  try {
    const r = await gw<{ account?: Account; error?: string }>('/admin/api/account/refresh', { id: a.id });
    if (r.error) throw new Error(r.error);
    toast(`${accLabel(a)} 余额已刷新`);
    await load();
  } catch (e) {
    toast(`${accLabel(a)} 刷新失败：${(e as Error).message}`, 'bad');
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}

// 删除不用二级确认页：同一按钮点两次才真正删除，3 秒后自动复位
function requestDelete(a: Account, btn: HTMLButtonElement): void {
  if (pendingDeleteId !== a.id) {
    pendingDeleteId = a.id;
    btn.textContent = '确认?';
    window.clearTimeout(pendingDeleteTimer);
    pendingDeleteTimer = window.setTimeout(() => {
      if (pendingDeleteId === a.id) {
        pendingDeleteId = '';
        btn.textContent = '删除';
      }
    }, 3000);
    return;
  }
  pendingDeleteId = '';
  window.clearTimeout(pendingDeleteTimer);
  void doDelete(a, btn);
}

async function doDelete(a: Account, btn: HTMLButtonElement): Promise<void> {
  btn.disabled = true;
  try {
    const r = await gw<{ ok?: boolean; error?: string }>('/admin/api/account/delete', { id: a.id });
    if (r.ok === false) throw new Error(r.error || '删除失败');
    toast(`已删除 ${accLabel(a)}`);
    await load();
  } catch (e) {
    btn.disabled = false;
    btn.textContent = '删除';
    toast(`删除失败：${(e as Error).message}`, 'bad');
  }
}

let lastGoSig = '';
function renderGo(): void {
  const box = $('#goRows');
  if (!box) return;
  const on = (state.backend || 'qwenwork') === 'opencode';
  const sig = JSON.stringify([on]);
  if (sig === lastGoSig) return;
  lastGoSig = sig;
  box.innerHTML = `<div class="lacc"><div class="l1">
      <button class="sm" data-a="switch-go" ${on ? 'disabled' : ''} title="${on ? '当前走 opencode（Go 订阅直连）' : '切换到 opencode（Go 订阅直连）'}">切换到 opencode</button>
      ${on ? '<span class="tag ok">使用中</span>' : ''}
    </div></div>`;
  box.querySelector<HTMLButtonElement>('[data-a="switch-go"]')?.addEventListener('click', () => void switchToOpencode());
}

async function switchToOpencode(): Promise<void> {
  try {
    const r = await gw<{ ok?: boolean; error?: string }>('/admin/api/backend/switch', { backend: 'opencode' });
    if (r.ok === false) throw new Error(r.error || '切换失败');
    toast('已切到 opencode');
    await load();
  } catch (e) {
    toast(`切换到 opencode 失败：${(e as Error).message}`, 'bad');
  }
}

// 标题栏 ↻：刷新全部千问账号余额（真打上游，手动触发）
async function refreshAll(): Promise<void> {
  if (refreshing) return;
  refreshing = true;
  await publishControls();
  try {
    const qr = await gw<{ ok?: boolean; results?: { ok?: boolean }[]; error?: string }>('/admin/api/quota/refresh-all', {});
    if (qr.ok === false) throw new Error(qr.error || '刷新失败');
    lastAccSig = '';
    const okN = (qr.results || []).filter((x) => x.ok).length;
    toast(`已刷新（${okN}/${(qr.results || []).length}）`);
    await load();
  } catch (e) {
    toast(`刷新失败：${(e as Error).message}`, 'bad');
  } finally {
    refreshing = false;
    await publishControls();
    fitHeight();
  }
}

// ---------- 数据 ----------
function renderAll(): void {
  lastNodeSig = '';
  lastAccSig = '';
  lastGoSig = '';
  renderNode();
  renderAccounts();
  renderGo();
  fitHeight();
}

async function load(): Promise<void> {
  if (polling) {
    reloadQueued = true;
    return;
  }
  polling = true;
  try {
    const r = await svc('GET', '/overview');
    const d = await readJson<Overview>(r);
    if (!d.ok) throw new Error(d.error || '网关无响应');
    if (lastPollError) {
      lastPollError = '';
      banner('');
    }
    state = d.state || {};
    node = d.node || {};
    renderNode();
    renderAccounts();
    renderGo();
    fitHeight();
  } catch (e) {
    const msg = (e as Error).message || String(e);
    if (msg !== lastPollError) {
      lastPollError = msg;
      banner(`反代数据读取失败：${msg}`);
      fitHeight();
    }
  } finally {
    polling = false;
    if (reloadQueued) {
      reloadQueued = false;
      void load();
    }
  }
}

function boot(): void {
  renderAll();
  void publishControls();
  void load();
  window.setInterval(() => {
    if (document.hidden) return;
    void load();
  }, 3000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void load();
  });
  $('#allRefresh')?.addEventListener('click', () => void refreshAll());
}

host.onReady((ctx) => {
  applyHostReady(ctx, document.documentElement);
  if (booted) return;
  booted = true;
  boot();
});