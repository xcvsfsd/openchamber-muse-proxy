// 「网络代理」独立面板：只做管理（代理出口与控制口 / 千问 OAuth）。
// 状态展示（节点 / 账号 / Go 额度）在状态区的 statusSection 里；面板密码与小模型已移除。
import { connectHost } from '@openchamber/sdk';
import { applyHostReady } from '@openchamber/sdk/ui';

type NodeData = { ok?: boolean; proxy?: string; ctl?: string; error?: string };
type Overview = { ok: boolean; error?: string; node?: NodeData };

const host = connectHost();
const root = document.querySelector<HTMLElement>('#root');
if (!root) throw new Error('Missing #root');

let node: NodeData = {};
let booted = false;
let authTimer = 0;

const $ = <T extends HTMLElement = HTMLElement>(sel: string): T | null => document.querySelector<T>(sel);
const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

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
*{box-sizing:border-box}
html,body{height:100%}
body{margin:0;background:var(--oc-bg,#131210);color:var(--oc-fg,#e6e1d5);font:13px/1.5 var(--oc-font,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif)}
#app{padding:10px;display:flex;flex-direction:column;gap:8px;max-width:640px}
#banner{background:#3a2220;border:1px solid #7d3a35;color:#efa49a;border-radius:8px;padding:7px 10px;font-size:12px}
#banner[hidden]{display:none}
.sec{background:var(--oc-elevated,#1e1c18);border:1px solid var(--oc-border,#35322a);border-radius:10px;padding:9px 12px 10px}
.sec h3{font-size:13px;margin:0 0 7px;color:#e8a87c;font-weight:600}
.row{display:flex;align-items:center;gap:7px;margin:5px 0;font-size:12.5px;flex-wrap:wrap}
.grow{flex:1;min-width:120px}
label.lbl{width:38px;font-size:12px;color:var(--oc-muted,#9a9484);flex:none}
input{width:100%;background:var(--oc-bg,#14120f);color:var(--oc-fg,#e6e1d5);border:1px solid var(--oc-border,#3d392f);border-radius:6px;font:inherit;font-size:12.5px;padding:5px 8px}
input:focus{outline:none;border-color:#8a5a33}
.mstat{font-size:12px;color:var(--oc-muted,#9a9484)}
.mut{font-size:12px;color:var(--oc-muted,#9a9484)}
button{font:inherit;padding:3px 10px;font-size:12.5px;border-radius:7px;border:1px solid var(--oc-border,#3d392f);background:var(--oc-elevated,#2a2721);color:var(--oc-fg,#e6e1d5);cursor:pointer;white-space:nowrap}
button:hover{border-color:var(--oc-muted,#6b6250)}
button:disabled{opacity:.5;cursor:wait}
button.pri{background:#b3542e;border-color:#b3542e;color:#fff}
.authurl{background:var(--oc-bg,#14120f);border:1px solid var(--oc-border,#3d392f);border-radius:6px;padding:5px 7px;margin:6px 0;word-break:break-all;font-size:12px;max-height:96px;overflow:auto}
#toast{position:fixed;left:10px;right:10px;bottom:10px;z-index:40;background:var(--oc-elevated,#222);border:1px solid var(--oc-border,#4a4436);border-radius:9px;padding:8px 12px;font-size:12.5px;line-height:1.45;box-shadow:0 6px 24px #0008;opacity:0;transform:translateY(8px);pointer-events:none;transition:opacity .15s,transform .15s;max-height:40%;overflow:auto}
#toast.show{opacity:1;transform:none}
#toast.bad{border-color:#7d3a35;color:#efa49a}
</style>
<div id="app">
  <div id="banner" hidden></div>
  <div class="sec" id="sec-px">
    <h3>1 · 代理出口 / 控制口（host:port，清空=直连）</h3>
    <div class="row"><label class="lbl" for="pxHttp">出口</label><span class="grow"><input id="pxHttp" type="text" /></span><button id="pxHttpSave">保存</button></div>
    <div class="row"><label class="lbl" for="pxCtl">控制口</label><span class="grow"><input id="pxCtl" type="text" /></span><button id="pxCtlSave">保存</button></div>
    <div class="row"><span class="mstat">保存后自动重启代理生效（约 10 秒）。</span></div>
  </div>
  <div class="sec" id="sec-qw">
    <h3>2 · 千问授权（OAuth）</h3>
    <div class="row"><button class="pri" id="authStart">授权登录</button><span class="mstat">走完自动入库，授权链接显示在下方</span></div>
    <div id="authBox"></div>
  </div>
</div>
<div id="toast"></div>
`;

function paint(): void {
  const px = $('#pxHttp') as HTMLInputElement | null;
  if (px) px.value = node.proxy || '';
  const ctl = $('#pxCtl') as HTMLInputElement | null;
  if (ctl) ctl.value = node.ctl || '';
}

async function load(): Promise<void> {
  try {
    const r = await svc('GET', '/overview');
    const d = await readJson<Overview>(r);
    if (!d.ok) throw new Error(d.error || '网关无响应');
    banner('');
    node = d.node || {};
    paint();
  } catch (e) {
    banner(`反代管理数据读取失败：${(e as Error).message}`);
  }
}

async function saveProxy(k: 'MUSE_PROXY_HTTP' | 'MUSE_PROXY_CTL'): Promise<void> {
  const id = k === 'MUSE_PROXY_HTTP' ? '#pxHttp' : '#pxCtl';
  const val = ((document.querySelector(id) as HTMLInputElement | null)?.value || '').trim();
  if (val && !/^[^:\s]+:\d+$/.test(val)) {
    toast('格式应为 host:port，清空=直连', 'bad');
    return;
  }
  try {
    const r = await gw<{ ok?: boolean; error?: string; message?: string }>('/admin/api/secrets/set', { k, v: val });
    if (r.ok === false) throw new Error(r.error || '保存失败');
    toast(r.message || '已写入并重启代理');
    window.setTimeout(() => void load(), 2500);
  } catch (e) {
    toast(`保存失败：${(e as Error).message}`, 'bad');
  }
}

async function startAuth(): Promise<void> {
  const box = $('#authBox');
  if (!box) return;
  box.innerHTML = '<div class="mut" style="margin-top:6px">正在生成授权链接…</div>';
  try {
    const r = await gw<{ flowId?: string; url?: string; error?: string }>('/admin/api/login/start', {});
    if (!r.url || !r.flowId) throw new Error(r.error || '没有拿到授权链接');
    const flowId = r.flowId;
    const url = r.url;
    box.innerHTML = `<div class="mut" style="margin-top:6px">打开授权链接完成登录，自动检测入库（5 分钟有效）：</div>
      <div class="authurl">${esc(url)}</div>
      <div class="row"><button id="authCopy">复制链接</button><button class="pri" id="authOpen">打开授权页</button><span class="mut" id="authMsg">等待授权…</span></div>`;
    $('#authCopy')?.addEventListener('click', () => void host.writeClipboard(url).then(() => toast('链接已复制')).catch(() => toast('复制失败', 'bad')));
    $('#authOpen')?.addEventListener('click', () => void host.openUrl(url).catch(() => toast('打开失败', 'bad')));
    window.clearInterval(authTimer);
    const t0 = Date.now();
    authTimer = window.setInterval(() => {
      void (async () => {
        if (Date.now() - t0 > 300000) {
          window.clearInterval(authTimer);
          const el = $('#authMsg');
          if (el) el.textContent = '授权超时，请重新生成';
          return;
        }
        try {
          const p = await gw<{ status?: string; error?: string }>(`/admin/api/login/poll?flowId=${encodeURIComponent(flowId)}`);
          if (p.status === 'ok') {
            window.clearInterval(authTimer);
            const el = $('#authMsg');
            if (el) el.textContent = '授权成功，账号已添加';
            toast('账号已添加');
            await load();
          }
        } catch (e) {
          window.clearInterval(authTimer);
          const el = $('#authMsg');
          if (el) el.textContent = (e as Error).message;
        }
      })();
    }, 3000);
  } catch (e) {
    box.innerHTML = `<div style="color:#e08a80;margin-top:6px">生成授权链接失败：${esc((e as Error).message)}</div>`;
  }
}

function boot(): void {
  $('#pxHttpSave')?.addEventListener('click', () => void saveProxy('MUSE_PROXY_HTTP'));
  $('#pxCtlSave')?.addEventListener('click', () => void saveProxy('MUSE_PROXY_CTL'));
  $('#authStart')?.addEventListener('click', () => void startAuth());
  void load();
}

host.onReady((ctx) => {
  applyHostReady(ctx, document.documentElement);
  if (booted) return;
  booted = true;
  boot();
});