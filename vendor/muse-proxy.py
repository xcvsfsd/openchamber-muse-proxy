#!/usr/bin/env python3
"""muse-proxy: 给 OpenCode 用的本地分流反向代理。
源码唯一真相：openchamber-muse-proxy 仓 vendor/muse-proxy.py。
部署：scripts/install.sh 拷到 ~/.local/bin/muse-proxy 并注册 systemd user 服务。

按请求体里的 model 字段决定上游链路：
  * model 以 muse / beam 开头 → 经 HTTP 代理（MUSE_PROXY_HTTP，如 127.0.0.1:7897）访问 opencode.ai
  * go 订阅线（/zen/go 前门，opencode-go 经此进代理）：
  *   opencode-go/qwen3.8-flash → 固定走本地 QwenWork 网关 deepseek-flash（DeepSeek V4 Flash）；
  *     只改写发往网关的请求 model，GET /models 仍直连透传，opencode 侧模型特征不动；
 *   opencode-go/step-5 → 只走本地 QwenWork 网关 step-5（与 qwen3.8-flash 同路不同模型）；
 * stepfun 链路（/stepfun/v1 前门）：StepFun (China) step-5 按 STEP5_ROUTE 走（现用 stepcode）；
  *   stepfun 的 step-5 在 opencode.json 里覆盖 baseURL 走 /stepfun/v1 前门，按 STEP5_ROUTE 路由；
  *   其中 stepcode 路线同时仿 Step Code 指纹发包：User-Agent、x-step-client、x-step-client-version、
  *   x-session-id 照 Step-Code 源码拼，去掉 x-opencode-* 等外露头，
  *   body 缺 stream_options.include_usage 时补上，降低风控概率
  * 其他模型           → 直连 opencode.ai，完全不受代理节点影响

前缀列表可用环境变量 MUSE_PROXY_MODEL_PREFIXES 覆盖（逗号分隔，默认 muse,beam）。

只监听 127.0.0.1，SSE 流式原样透传。纯标准库，无第三方依赖。

muse 链路额外做三件事：
  1. 发请求前快速探节点活性（3s），死了立刻报错，不让对话干等
  2. 探活失败 / 403 地区限制 → 通过 mihomo 控制口自动换节点重试一次
  3. 任何失败都返回 JSON 错误，OpenCode 会把原因显示在对话里

用法: muse-proxy [--port 8788] [--upstream opencode.ai] [--proxy host:port]
健康检查: curl http://127.0.0.1:8788/__health
"""
import argparse
import atexit
import concurrent.futures
import functools
import http.client
import http.server
import json
import math
import os
import socket
import ssl
import sys
import threading
import time
import urllib.parse
import urllib.request
import uuid
from collections import deque

DEFAULT_PORT = 8788
DEFAULT_UPSTREAM = "opencode.ai"
# 代理与控制口都是本机部署相关的地址，源码里不放具体主机：
# 用 MUSE_PROXY_HTTP（--proxy）/ MUSE_PROXY_CTL 注入，例如 install.sh --proxy <host>:7897。
# 留空 = 该能力不启用（代理模式会退回直连，换节点相关接口返回未配置）。
DEFAULT_PROXY = ""


def _env_list(name: str, default: str) -> list:
    return [s.strip().lower() for s in (os.environ.get(name) or default).split(",") if s.strip()]


# 走代理的模型前缀：muse* 有地区限制走代理；beam* 也一并走代理
PROXY_PREFIXES = _env_list("MUSE_PROXY_MODEL_PREFIXES", "muse,beam")
MUSE_PREFIX = PROXY_PREFIXES[0] if PROXY_PREFIXES else "muse"  # /__health 兼容字段

# Step Code 链路：活动额度走这里，直连 api.stepfun.com，不经 7897 代理
STEP_UPSTREAM = os.environ.get("MUSE_PROXY_STEP_UPSTREAM", "api.stepfun.com")
# 只有 step-5 / step-3.x-flash / go-qwen3.8-flash 走 Step 链路；其他模型不能误接进来。
STEP_PREFIXES = _env_list("MUSE_PROXY_STEP_PREFIXES", "step-5,stepfun/step-5,step-3.5-flash,step-3.7-flash,stepfun/step-3.5-flash,stepfun/step-3.7-flash,step-3.5-flash-2603,stepfun/step-3.5-flash-2603,qwen3.8-flash,opencode-go/qwen3.8-flash")
# Step Flash 系列（3.5/3.7）与 go-qwen3.8-flash 单独映射到 QW 标准档，不走 step-5 额度。
# 注意：opencode 侧模型特征不动（GET /models 仍直连透传），仅改写发往网关的请求 model。
STEP_FLASH_PREFIXES = _env_list("MUSE_PROXY_STEP_FLASH_PREFIXES", "step-3.5-flash,step-3.7-flash,stepfun/step-3.5-flash,stepfun/step-3.7-flash,step-3.5-flash-2603,stepfun/step-3.5-flash-2603,qwen3.8-flash,opencode-go/qwen3.8-flash")
STEP_AUTH_FILE = os.path.expanduser(
    os.environ.get("MUSE_PROXY_STEP_AUTH_FILE", "~/.stepcode/auth.json"))

# step-5 三路切换（OpenChamber 选 StepFun (China) step-5 时的实际走法）：
#   official  → step官网api：原样透传客户端的 StepFun Key，直连 api.stepfun.com
#   stepcode  → stepcode反代：换 Step Code OAuth + 指纹，走活动额度（旧行为）
#   qwenwork  → qwenwork反代：转给本地 QwenWork 网关，走 QW 每天 100 积分里的 step-5 额度（默认）
# 改 ~/.config/muse-proxy/env 里 MUSE_PROXY_STEP5_ROUTE 后重启代理生效。
STEP5_ROUTE = (os.environ.get("MUSE_PROXY_STEP5_ROUTE", "qwenwork") or "qwenwork").strip().lower()
if STEP5_ROUTE not in ("official", "stepcode", "qwenwork"):
    STEP5_ROUTE = "qwenwork"

def _parse_gateway(url: str):
    u = urllib.parse.urlsplit(url)
    tls = u.scheme == "https"
    host = u.hostname or "127.0.0.1"
    port = u.port or (443 if tls else 80)
    return host, port, tls

# QwenWork 网关（OpenAI 兼容，muse-proxy 只做透传，不碰 QW 私有协议）。
# 网关自己负责 QW 登录/续期（QW 桌面端每天 100 积分），例：开源 qwenwork2api 系默认跑 127.0.0.1:8790。
QW_GATEWAY = (os.environ.get("MUSE_PROXY_QW_GATEWAY", "http://127.0.0.1:8790")
              or "http://127.0.0.1:8790").rstrip("/")
QW_HOST, QW_PORT, QW_TLS = _parse_gateway(QW_GATEWAY)
QW_HOSTHEADER = (QW_HOST if (QW_TLS and QW_PORT == 443)
                 or (not QW_TLS and QW_PORT == 80)
                 else f"{QW_HOST}:{QW_PORT}")
# 发给 QW 网关的上游模型名（桌面 2.5.1 实测键就是 step-5；以网关 /v1/models 实测为准）
QW_STEP5_MODEL = (os.environ.get("MUSE_PROXY_QW_STEP5_MODEL", "step-5") or "step-5").strip()
# Step Flash 系列 / go-qwen3.8-flash 转 QW 的上游模型名（现用 deepseek-flash；gateway /v1/models 实测键）
QW_FLASH_MODEL = (os.environ.get("MUSE_PROXY_QW_FLASH_MODEL", "flash") or "flash").strip()

# 网关 API Key：QW 网关要求 Bearer 鉴权。
# 明文放 env 或走独立 key 文件（默认 ~/.config/muse-proxy/qw-gateway.key，600 权限）。
def _load_gw_key(env_name: str, file_env: str, default_file: str) -> str:
    t = (os.environ.get(env_name) or "").strip()
    if t:
        return t
    try:
        with open(os.path.expanduser(os.environ.get(file_env, default_file))) as f:
            return f.read().strip()
    except Exception:
        return ""


QW_API_KEY = _load_gw_key("MUSE_PROXY_QW_API_KEY", "MUSE_PROXY_QW_API_KEY_FILE",
                          "~/.config/muse-proxy/qw-gateway.key")

# WorkBuddy 网关（CodeBuddy domestic，OpenAI 兼容，默认 127.0.0.1:8789）。
# 本地可信直调：不透传 opencode-go 的 Bearer，由 wb-gateway 自行注入 CodeBuddy 鉴权。
WB_GATEWAY = (os.environ.get("MUSE_PROXY_WB_GATEWAY", "http://127.0.0.1:8789")
              or "http://127.0.0.1:8789").rstrip("/")
WB_HOST, WB_PORT, WB_TLS = _parse_gateway(WB_GATEWAY)
WB_HOSTHEADER = (WB_HOST if (WB_TLS and WB_PORT == 443)
                 or (not WB_TLS and WB_PORT == 80)
                 else f"{WB_HOST}:{WB_PORT}")
WB_STEP5_MODEL = (os.environ.get("MUSE_PROXY_WB_STEP5_MODEL", "step-5") or "step-5").strip()
# 网关路线统一表：目前只有 qwenwork，走网关（预留结构，以后加新路线不用改转发逻辑）。
STEP5_GW = {
    "qwenwork": {"env": "MUSE_PROXY_QW_GATEWAY", "url": QW_GATEWAY, "host": QW_HOST,
                 "port": QW_PORT, "tls": QW_TLS, "hostheader": QW_HOSTHEADER, "model": QW_STEP5_MODEL,
                 "apikey": QW_API_KEY},
}
# go 订阅线网关表：qwenwork（QW 免费额度）与 workbuddy（CodeBuddy domestic，本地可信）二选一；
# stepcode 走复用分支（OAuth+指纹直连 api.stepfun.com），direct 则不拦截、原生走 go 订阅。
GO_GW = {
    "qwenwork": {"env": "MUSE_PROXY_QW_GATEWAY", "url": QW_GATEWAY, "host": QW_HOST,
                 "port": QW_PORT, "tls": QW_TLS, "hostheader": QW_HOSTHEADER,
                 "apikey": QW_API_KEY, "kind": "qw"},
    "workbuddy": {"env": "MUSE_PROXY_WB_GATEWAY", "url": WB_GATEWAY, "host": WB_HOST,
                  "port": WB_PORT, "tls": WB_TLS, "hostheader": WB_HOSTHEADER,
                  "apikey": "", "kind": "wb"},
}

# ---- go 订阅线（opencode-go 经 /zen/go/v1）：Qwen3.8 Flash 与 step-5 转 QW 网关 ----
# StepFun (China) 已废弃 QW 反代、只保留原生 api；go 线独立开关，不再复用 STEP5_ROUTE。
# step-5 支持 qwenwork | workbuddy | stepcode | direct 四档；
# qwen3.8-flash 固定走 qwenwork 的 deepseek-flash，保持 opencode 侧模型名/特征不动
# （仅改写发往网关的请求 model，GET /models 仍直连透传）。
GO_STEP5_ROUTE = (os.environ.get("MUSE_PROXY_GO_STEP5_ROUTE", "qwenwork") or "qwenwork").strip().lower()
if GO_STEP5_ROUTE not in ("qwenwork", "workbuddy", "wb", "stepcode", "direct", "official"):
    GO_STEP5_ROUTE = "qwenwork"
if GO_STEP5_ROUTE == "wb":
    GO_STEP5_ROUTE = "workbuddy"

# go 订阅线 qwen3.8-flash 的后端：qwenwork（QW 积分）| workbuddy（WB 积分）。
# 两家都能接 deepseek：QW 用 deepseek-flash，WB 用 deepseek-v4.1-flash。
# 面板上点「积分后端」切的就是这一条——它才是日常跑代码的主力。
GO_FLASH_ROUTE = (os.environ.get("MUSE_PROXY_GO_FLASH_ROUTE", "qwenwork") or "qwenwork").strip().lower()
if GO_FLASH_ROUTE == "wb":
    GO_FLASH_ROUTE = "workbuddy"
if GO_FLASH_ROUTE not in ("qwenwork", "workbuddy"):
    GO_FLASH_ROUTE = "qwenwork"
# WB 那边接 deepseek 用哪个模型名（实测列表里是 deepseek-v4.1-flash[1M]）
WB_FLASH_MODEL = (os.environ.get("MUSE_PROXY_WB_FLASH_MODEL", "deepseek-v4.1-flash[1M]") or "deepseek-v4.1-flash[1M]").strip()
GO_QWEN38_PREFIXES = _env_list(
    "MUSE_PROXY_GO_QWEN38_PREFIXES",
    "qwen3.8-flash,opencode-go/qwen3.8-flash",
)
# go 线 step-5 只走 QW 网关（与 qwen3.8-flash 同路不同模型名）。
GO_STEP5_PREFIXES = _env_list(
    "MUSE_PROXY_GO_STEP5_PREFIXES",
    "step-5,opencode-go/step-5",
)


def load_step_token() -> str:
    t = (os.environ.get("STEP_PLAN_OAUTH_TOKEN") or "").strip()
    if t:
        return t
    try:
        with open(STEP_AUTH_FILE) as f:
            d = json.load(f)
        c = d.get("step", d)
        return (c.get("access") or "").strip()
    except Exception:
        return ""


# ---------------- Step Code 指纹仿真 ----------------
# 依据 Step-Code 源码：
#  providers/src/utils/pi-user-agent.ts  → User-Agent: stepcode (<os> <release>; <arch>) <client>/<ver>
#  coding-agent/src/step/trace-headers.ts → x-step-client / x-step-client-version 必带；
#    发往 api.stepfun.com / api.stepfun.ai 必带 x-session-id
#  coding-agent/src/step/environment.ts   → x-step-client 默认值 stepcode-cli
#  step-provider/index.ts                 → chat 在 {base}/v1/chat/completions，
#    头只有 accept + authorization（User-Agent 由协议适配层统一加）
def _step_client_version() -> str:
    v = (os.environ.get("MUSE_PROXY_STEP_CLIENT_VERSION") or "").strip()
    if v:
        return v
    try:
        import re
        import subprocess
        p = subprocess.run(["step", "--version"], capture_output=True, text=True, timeout=5)
        m = re.search(r"(\d+\.\d+\.\d+)", (p.stdout or "") + (p.stderr or ""))
        if m:
            return m.group(1)
    except Exception:
        pass
    return "1.4.2"


def _node_platform() -> str:
    s = sys.platform
    if s.startswith("win"):
        return "win32"
    return "darwin" if s == "darwin" else "linux"


def _node_arch() -> str:
    import platform as _plat
    m = _plat.machine().lower()
    if m in ("x86_64", "amd64"):
        return "x64"
    if m in ("aarch64", "arm64"):
        return "arm64"
    return m or "x64"


# 客户端身份：活动额度（桌面端 Step 5 限时免费等）按 x-step-client 放行，
# 实测 stepcode-cli 会触发 "no active step plan subscription"，stepcode-desktop 才放行。
# 服务端读这对值决定哪些客户端版本可用专属容量（见 trace-headers 注释）。
# 可用环境变量 MUSE_PROXY_STEP_CLIENT 覆盖。
STEP_CLIENT = (os.environ.get("MUSE_PROXY_STEP_CLIENT", "stepcode-desktop") or "stepcode-desktop").strip()
STEP_CLIENT_VERSION = _step_client_version()


def _node_release() -> str:
    import platform as _plat
    try:
        return _plat.release() or "unknown"
    except Exception:
        return "unknown"


STEP_USER_AGENT = (
    f"stepcode ({_node_platform()} {_node_release()}; {_node_arch()}) "
    f"{STEP_CLIENT}/{STEP_CLIENT_VERSION}"
)

# x-session-id：Step Code 发往自家域名必带。代理收不到真实会话 id，
# 用固定值（环境可配）模拟一个长期 CLI 会话，比每次随机更像真人。
def _step_session_id() -> str:
    v = (os.environ.get("MUSE_PROXY_STEP_SESSION_ID") or "").strip()
    if v:
        return v
    import uuid
    return uuid.uuid4().hex


STEP_SESSION_ID = _step_session_id()


def _env_int(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name) or default)
    except ValueError:
        return default


def _env_float(name: str, default: float) -> float:
    try:
        return float(os.environ.get(name) or default)
    except (TypeError, ValueError):
        return default


# 网关路线温和流控：只做请求间隔 pacing（默认 0.5s），把突发并行摊平，
# 避免 N 个子代理同时开火打爆 WB/QW 上游。只管"出发节奏"，不管并发数
# （流式长连接不占位；网关自带排队/冷却兜底）。调 0 即关闭。
GW_MIN_INTERVAL = max(0.0, _env_float("MUSE_PROXY_GW_MIN_INTERVAL", 0.5))
GW_START_LOCK = threading.Lock()
GW_NEXT_START = 0.0

# step 链路只做防御性流控：不提高并发、不发送后重试、遇认证/限流错误先冷却。
# 这些配置不影响 muse/beam 老链路。
STEP_MAX_CONCURRENCY = max(1, _env_int("MUSE_PROXY_STEP_MAX_CONCURRENCY", 1))
STEP_MIN_INTERVAL = max(0.0, _env_float("MUSE_PROXY_STEP_MIN_INTERVAL", 1.0))
STEP_QUEUE_TIMEOUT = max(0.0, _env_float("MUSE_PROXY_STEP_QUEUE_TIMEOUT", 30.0))
STEP_ERROR_COOLDOWN = max(1, _env_int("MUSE_PROXY_STEP_ERROR_COOLDOWN", 300))

STEP_SEMAPHORE = threading.BoundedSemaphore(STEP_MAX_CONCURRENCY)
STEP_START_LOCK = threading.Lock()
STEP_NEXT_START = 0.0
STEP_COOLDOWN_LOCK = threading.Lock()
STEP_COOLDOWN_UNTIL = 0.0
STEP_COOLDOWN_STATUS = 0
STEP_COOLDOWN_REASON = ""


def step_cooldown_active():
    with STEP_COOLDOWN_LOCK:
        remaining = max(0.0, STEP_COOLDOWN_UNTIL - time.monotonic())
        if remaining <= 0:
            return 0, "", 0.0
        return STEP_COOLDOWN_STATUS, STEP_COOLDOWN_REASON, remaining


def step_note_upstream_error(status: int, retry_after: str = "") -> None:
    """step 上游 401/403/429 时进入冷却，避免客户端立刻连环重试。"""
    if status not in (401, 403, 429):
        return
    cooldown = float(STEP_ERROR_COOLDOWN)
    if status == 429 and retry_after:
        try:
            cooldown = max(cooldown, float(retry_after))
        except (TypeError, ValueError):
            pass
    global STEP_COOLDOWN_UNTIL, STEP_COOLDOWN_STATUS, STEP_COOLDOWN_REASON
    with STEP_COOLDOWN_LOCK:
        STEP_COOLDOWN_UNTIL = max(STEP_COOLDOWN_UNTIL, time.monotonic() + cooldown)
        STEP_COOLDOWN_STATUS = status
        STEP_COOLDOWN_REASON = f"上游返回 {status}，代理暂停 step 请求 {cooldown:.0f}s"
    log(f"step 上游 {status}，进入冷却 {cooldown:.0f}s")


def step_guard_snapshot() -> dict:
    status, reason, remaining = step_cooldown_active()
    return {
        "max_concurrency": STEP_MAX_CONCURRENCY,
        "min_interval": STEP_MIN_INTERVAL,
        "queue_timeout": STEP_QUEUE_TIMEOUT,
        "error_cooldown": STEP_ERROR_COOLDOWN,
        "cooldown_remaining": round(remaining, 1),
        "cooldown_status": status,
        "cooldown_reason": reason,
    }


def _step_guard(fn):
    """只保护 stepcode 活动额度链路：限制并发、节流，并在冷却期内直接拒绝。
    official / 网关路线走各自上游的正常限流，这里不拦。"""
    @functools.wraps(fn)
    def wrapped(self, method):
        if STEP5_ROUTE != "stepcode":
            return fn(self, method)
        if not self.path.startswith(("/step_plan", "/stepfun")):
            return fn(self, method)
        if not STEP_SEMAPHORE.acquire(timeout=STEP_QUEUE_TIMEOUT):
            msg = f"step 链路繁忙（最多 {STEP_MAX_CONCURRENCY} 个并发），请稍后再试"
            log(f"[{method} {self.path}] {msg}")
            self.send_proxy_error(429, msg)
            return
        try:
            status, reason, remaining = step_cooldown_active()
            if status:
                msg = f"step 链路冷却中（约 {remaining:.0f}s 后恢复）：{reason}"
                log(f"[{method} {self.path}] {msg}")
                self.send_proxy_error(status, msg)
                return
            global STEP_NEXT_START
            with STEP_START_LOCK:
                wait = STEP_NEXT_START - time.monotonic()
                if wait > 0:
                    time.sleep(wait)
                STEP_NEXT_START = time.monotonic() + STEP_MIN_INTERVAL
            return fn(self, method)
        finally:
            STEP_SEMAPHORE.release()
    return wrapped


def _env_flag(name: str, default: bool) -> bool:
    v = os.environ.get(name)
    if v is None:
        return default
    return v.strip().lower() not in ("0", "false", "no", "off")


# 超时分层：建连要快失败，首字节要等得住模型思考，流式空闲别太短
CONNECT_TIMEOUT = _env_int("MUSE_PROXY_CONNECT_TIMEOUT", 8)      # 上游建连(含TLS/隧道)
BODY_READ_TIMEOUT = _env_int("MUSE_PROXY_BODY_TIMEOUT", 60)      # 读客户端请求体
FIRST_BYTE_TIMEOUT = _env_int("MUSE_PROXY_FIRST_TIMEOUT", 60)    # 等上游首字节
STREAM_IDLE_TIMEOUT = _env_int("MUSE_PROXY_IDLE_TIMEOUT", 180)   # 流中途两次数据间隔

# 探活在后台线程做，主流程只读缓存、永不等待探活：
# 后台每 PROBE_INTERVAL 秒做一次 CONNECT+TLS 握手 + 控制口组/节点刷新
PREFLIGHT = _env_flag("MUSE_PROXY_PREFLIGHT", True)
PREFLIGHT_TIMEOUT = _env_int("MUSE_PROXY_PREFLIGHT_TIMEOUT", 3)
PROBE_INTERVAL = _env_int("MUSE_PROXY_PROBE_INTERVAL", 10)

# mihomo 控制口（Clash Verge: 外部控制器监听地址），用来换节点
CTL = os.environ.get("MUSE_PROXY_CTL", "")
CTL_SECRET_FILE = os.path.expanduser("~/.config/clash-ctl/secret")
AUTOSWITCH = _env_flag("MUSE_PROXY_AUTOSWITCH", True)
# 节点优先级：美国01 > 伦敦01 > 新加坡专线01 > 日本高速01
PREFERRED_NODES = [
    n.strip() for n in os.environ.get(
        "MUSE_PROXY_NODES",
        "🇺🇸美国01|流媒体|0.1x,🇬🇧英国伦敦01|流媒体|0.1x,🇸🇬新加坡专线01|BGP|流媒体,🇯🇵日本高速01|BGP|CUCM",
    ).split(",") if n.strip()
]
# muse 禁用节点：香港/台湾出口对 muse 不通（403 RegionError），一律不选，当前是它也要换走
BLOCK_KEYWORDS = [
    k.strip().lower() for k in os.environ.get(
        "MUSE_PROXY_BLOCK_NODES", "香港,hong kong,hongkong,台湾,taiwan"
    ).split(",") if k.strip()
]

# Clash 刷新（/__clash-refresh 用）：订阅更新 + 节点测速
CLASH_TEST_URL = os.environ.get(
    "MUSE_PROXY_CLASH_TEST_URL", "http://cp.cloudflare.com/generate_204")
CLASH_TEST_TIMEOUT = _env_int("MUSE_PROXY_CLASH_TEST_TIMEOUT", 4)  # 单节点测速秒
CLASH_TOP_N = _env_int("MUSE_PROXY_CLASH_TOP_N", 5)  # 取前 N 个最快
# 测速时跳过的非真实节点（流量显示/套餐显示/功能位）
SKIP_NODES = ("DIRECT", "REJECT", "GLOBAL", "自动选择", "故障转移")

CFG = {"port": DEFAULT_PORT, "upstream": DEFAULT_UPSTREAM, "proxy": DEFAULT_PROXY}

# 最近一次异常，/__health 里能看到，方便事后确认是不是本地这一跳出的问题
LAST = {"time": "", "route": "", "path": "", "error": ""}

# 节点探活结果缓存：只由后台线程写，主流程只读
PROBE = {"ts": 0.0, "ok": True, "err": ""}

# 当前策略组与节点缓存：只由后台线程 / 换节点时写，主流程只读
GROUP = {"ts": 0.0, "group": "", "now": ""}

# 后台探活线程状态
PROBER = {"runs": 0, "failures": 0, "last_run": ""}

_STATE_LOCK = threading.Lock()

# 请求序号：#sid 唯一标识来源。落盘后跨重启继续递增，避免新旧记录 sid 撞车。
REQ_SEQ = 0

# 落盘位置：面板要跨重启看到历史请求，只放内存每次重启就归零。
# 默认 ~/.local/state/muse-proxy/，可用 MUSE_PROXY_STATE_DIR 改到别处。
STATE_DIR = os.path.expanduser(
    os.environ.get("MUSE_PROXY_STATE_DIR", "~/.local/state/muse-proxy"))
RECENT_FILE = os.path.join(STATE_DIR, "recent.json")
USAGE_FILE = os.path.join(STATE_DIR, "usage.json")
# 最近请求保留条数：面板按会话分组，200 条足够铺开十几个会话；文件也就几十 KB。
RECENT_MAX = int(os.environ.get("MUSE_PROXY_RECENT_MAX", "200"))
RECENT_SAVE_MIN_MS = 3000   # 至少隔这么久才写一次盘（高并发时合并写入）
_recent_dirty = False
_recent_saved_at = 0.0


# 流量统计：实时网速 + 累计流量（只记内存，重启清零）
# up = 收到请求体（客户端→代理），down = 发出响应体（代理→客户端）
TRAFFIC = {
    "up": 0, "down": 0,
    "up_muse": 0, "down_muse": 0,
    "events": deque(maxlen=1200),  # (ts, up_n, down_n)，算窗口速率用
}

# 进程内累计用量（面板「缓存命中率」用）。只统计带 usage 的请求；
# 按自然日切分（跨天自动归零），落盘后跨重启保留当天累计。
USAGE = {
    "day": "",
    "requests": 0,      # 有 usage 的请求数
    "cold": 0,          # 命中 0 的请求数（每条都要付全价）
    "prompt": 0,        # prompt token 总量（含命中）
    "cached": 0,        # 命中总量
    "completion": 0,    # 输出总量
}


def _state_write(path: str, obj) -> None:
    """原子写 JSON 状态：先写临时文件再 rename，进程被杀也不会留半个文件。"""
    try:
        os.makedirs(STATE_DIR, exist_ok=True)
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
        os.replace(tmp, path)
    except Exception as e:
        log(f"[state] 写 {path} 失败：{e}")


def _state_read(path: str, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default
    except Exception as e:
        log(f"[state] 读 {path} 失败（按空处理）：{e}")
        return default


def save_recent(force: bool = False) -> None:
    """把最近请求落盘。高并发时按 RECENT_SAVE_MIN_MS 合并，避免每条都写盘。"""
    global _recent_dirty, _recent_saved_at
    now = time.time()
    with _STATE_LOCK:
        if not _recent_dirty:
            return
        if not force and (now - _recent_saved_at) * 1000 < RECENT_SAVE_MIN_MS:
            return
        snapshot = list(REQS_RECENT)
        _recent_dirty = False
        _recent_saved_at = now
        seq = REQ_SEQ
    _state_write(RECENT_FILE, {"seq": seq, "recent": snapshot})


def save_usage() -> None:
    with _STATE_LOCK:
        snapshot = dict(USAGE)
    _state_write(USAGE_FILE, snapshot)


def load_state() -> None:
    """启动时把上次的最近请求与当日用量读回来。

    - 最近请求整份读回（含 sid 序号），面板重启后仍能看到重启前的会话。
    - 当日用量只在同一天才恢复；跨天从零开始（统计口径就是「今日」）。
    """
    global REQ_SEQ
    data = _state_read(RECENT_FILE, {}) or {}
    recent = data.get("recent")
    if isinstance(recent, list) and recent:
        # 过滤掉明显坏掉的行，避免一条脏数据让整个面板渲染失败
        good = [r for r in recent if isinstance(r, dict) and r.get("at") and r.get("sid")]
        with _STATE_LOCK:
            REQS_RECENT.clear()
            REQS_RECENT.extend(good[-RECENT_MAX:])
            seq = data.get("seq")
            if isinstance(seq, int) and seq > 0:
                REQ_SEQ = seq
            else:
                try:
                    REQ_SEQ = max(int(str(r.get("sid") or 0)) for r in good)
                except ValueError:
                    REQ_SEQ = 0
        log(f"[state] 恢复最近请求 {len(good)} 条（序号续到 #{REQ_SEQ}）")

    u = _state_read(USAGE_FILE, {}) or {}
    if isinstance(u, dict) and u.get("day") == _stamp_full()[:10]:
        with _STATE_LOCK:
            for k in ("day", "requests", "cold", "prompt", "cached", "completion"):
                if isinstance(u.get(k), (int, str)):
                    USAGE[k] = u[k]
        log(f"[state] 恢复今日用量：{USAGE['requests']} 条请求，prompt {USAGE['prompt']}")


def usage_add(usage) -> None:
    """把一条请求的 usage 累加进当日统计。"""
    if not isinstance(usage, dict) or not usage:
        return
    pt = usage.get("prompt_tokens")
    if pt is None:
        pt = usage.get("input_tokens")
    ct = usage.get("completion_tokens")
    if ct is None:
        ct = usage.get("output_tokens")
    if not isinstance(pt, (int, float)):
        return
    cr = _cached_of(usage)
    day = _stamp_full()[:10]
    with _STATE_LOCK:
        if USAGE["day"] != day:
            USAGE.update(day=day, requests=0, cold=0, prompt=0, cached=0, completion=0)
        USAGE["requests"] += 1
        USAGE["prompt"] += int(pt)
        USAGE["cached"] += int(cr)
        if isinstance(ct, (int, float)):
            USAGE["completion"] += int(ct)
        if cr <= 0:
            USAGE["cold"] += 1
    # 每条都落盘：当日汇总就几行字，重写成本可忽略；
    # 不落盘的话重启后「今日缓存命中」会从半路重新累计，看着像算错。
    save_usage()


def usage_snapshot():
    with _STATE_LOCK:
        u = dict(USAGE)
    p = u.get("prompt") or 0
    c = u.get("cached") or 0
    miss = max(0, p - c)
    # 未命中按「全价」、命中按「约 1/10」估：命中部分的额外成本 ≈ miss × 9
    # （实测冷/温价差 45~70 倍，取 10 倍保守估计，只用于看量级）
    extra = miss * 9
    return {
        "day": u.get("day") or "",
        "requests": u.get("requests") or 0,
        "cold": u.get("cold") or 0,
        "prompt": p, "cached": c, "miss": miss, "completion": u.get("completion") or 0,
        # 不给四舍五入后的值：99.96% 会被前端再取整成 100%，看着像「永远全命中」
        "hit_rate": (math.floor(c / p * 1000) / 10) if p and c < p else (100.0 if p else 0.0),
        "wasted_tokens": extra,
        "note": "进程内累计，重启清零；冷=该前缀在此账号上首次出现按全价计费；wasted≈未命中若全命中可省下的等量 token",
    }
TRAFFIC_WINDOW = 5.0  # 速率窗口秒（滑动窗口内累计字节，用于 5s 内网速）


def traffic_add(up_n: int, down_n: int, muse: bool) -> None:
    now = time.time()
    with _STATE_LOCK:
        TRAFFIC["up"] += up_n
        TRAFFIC["down"] += down_n
        if muse:
            TRAFFIC["up_muse"] += up_n
            TRAFFIC["down_muse"] += down_n
        if up_n or down_n:
            TRAFFIC["events"].append((now, up_n, down_n))


def traffic_snapshot():
    now = time.time()
    with _STATE_LOCK:
        ev = [e for e in TRAFFIC["events"] if now - e[0] <= TRAFFIC_WINDOW]
        up = sum(e[1] for e in ev)
        down = sum(e[2] for e in ev)
        return {
            "up_bytes": TRAFFIC["up"], "down_bytes": TRAFFIC["down"],
            "up_muse": TRAFFIC["up_muse"], "down_muse": TRAFFIC["down_muse"],
            "up_rate": round(up / TRAFFIC_WINDOW, 1),
            "down_rate": round(down / TRAFFIC_WINDOW, 1),
            "up_window": up, "down_window": down,
            "window_s": TRAFFIC_WINDOW,
        }
# stage 流转：收请求 → 建连中 → 等上游首字节 → 流式传输 → 完成/失败
# 实时流程：每条转发请求的阶段追踪（面板判断卡住/失败用，只记内存，重启清零）
REQS_ACTIVE = {}           # sid -> entry（在途）
REQS_RECENT = deque(maxlen=RECENT_MAX)  # 已完成（新在前）；面板按会话分组，需要更长的窗口


def _usage_of_obj(o):
    """从一个 JSON 对象里取 usage；兼容 QW 把真值包在 raw_usage.data 里。

    Responses API 的流式事件把用量嵌在 response 里
    （{"type":"response.completed","response":{...,"usage":{...}}}），
    muse 这类直通 route 不经过翻译层，只能从这里取，否则面板整列是「—」。
    """
    if not isinstance(o, dict):
        return None
    u = o.get("usage")
    if isinstance(u, dict) and u:
        return u
    resp = o.get("response")
    if isinstance(resp, dict):
        u = resp.get("usage")
        if isinstance(u, dict) and u:
            return u
    ru = o.get("raw_usage")
    if isinstance(ru, dict):
        d = ru.get("data")
        if isinstance(d, dict) and d:
            return d
    return None


def _frame_usage(frame):
    """SSE data 段（可能是多行 data 拼接）里的 usage。"""
    try:
        text = frame.decode("utf-8", "replace").strip()
        if not text or text == "[DONE]":
            return None
        return _usage_of_obj(json.loads(text))
    except Exception:
        return None


def _chunk_usage(chunk: bytes):
    """直通流：一坨字节里可能含多帧，扫到最后一份 usage 为止。"""
    found = None
    try:
        for line in chunk.split(b"\n"):
            line = line.strip()
            if not line.startswith(b"data:"):
                continue
            body = line[5:].strip()
            if not body or body == b"[DONE]":
                continue
            u = _usage_of_obj(json.loads(body.decode("utf-8", "replace")))
            if u:
                found = u
    except Exception:
        return found
    return found


def _stamp_full() -> str:
    import datetime
    return datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def req_begin(method: str, path: str, model: str, route: str, size: int = 0,
              client_model: str = "", session: str = "") -> str:
    """登记一条新请求，返回 sid（#N，面板唯一标识）。

    model 是实际发给上游的模型名，client_model 是客户端请求里写的（会话）模型名；
    两者不同（如 qwen3.8-flash → deepseek-flash）时面板分两列显示。
    account 由响应头 X-Gateway-Account 回填（QW 网关标明这一条落在哪个号上）。
    """
    global REQ_SEQ
    now = time.time()
    with _STATE_LOCK:
        REQ_SEQ += 1
        sid = str(REQ_SEQ)
        REQS_ACTIVE[sid] = {
            "sid": sid, "start": now, "stage": "收请求", "stage_ts": now,
            "method": method, "path": path[:120], "model": model[:60],
            "client_model": (client_model or model)[:60], "account": "",
            "session": (session or "")[:80],
            "prompt_tokens": None, "cached_tokens": None, "completion_tokens": None,
            "route": route, "connect_ms": None,
            "up_first_ms": None, "e2e_first_ms": None, "sent": 0,
            "size": int(size or 0),
        }
    return sid


def req_set_account(sid: str, account: str) -> None:
    """上游响应头带回的账号（QW 网关 X-Gateway-Account），面板路由列用。"""
    if not account:
        return
    with _STATE_LOCK:
        e = REQS_ACTIVE.get(sid)
        if e is not None:
            e["account"] = str(account)[:40]


def req_set_usage(sid: str, usage) -> None:
    """记录这一条请求的 token 与缓存命中（面板用来判断「到底有没有吃上缓存」）。

    上游 usage 形状两种都见过：
      · OpenAI chat 直通：prompt_tokens / prompt_tokens_details.cached_tokens
      · 翻译层回给客户端的：input_tokens / cache_read_input_tokens
    """
    if not isinstance(usage, dict) or not usage:
        return
    def pick(*names):
        for n in names:
            v = usage.get(n)
            if isinstance(v, (int, float)):
                return int(v)
        return None
    pt = pick("prompt_tokens", "input_tokens")
    ct = pick("completion_tokens", "output_tokens")
    cr = pick("cache_read_input_tokens", "cached_tokens")
    if cr is None:
        det = usage.get("prompt_tokens_details") or usage.get("input_tokens_details") or {}
        if isinstance(det, dict):
            v = det.get("cached_tokens")
            cr = int(v) if isinstance(v, (int, float)) else None
    with _STATE_LOCK:
        e = REQS_ACTIVE.get(sid)
        # 只累加一次（同一条请求的 usage 帧可能被重复扫到）
        if e is not None and not e.get("_usage_added"):
            e["_usage_added"] = True
            _add = True
        else:
            _add = False
        if e is not None:
            if pt is not None: e["prompt_tokens"] = pt
            if ct is not None: e["completion_tokens"] = ct
            if cr is not None: e["cached_tokens"] = cr
    if _add:
        usage_add(usage)


def req_stage(sid: str, stage: str, route=None) -> None:
    with _STATE_LOCK:
        e = REQS_ACTIVE.get(sid)
        if e is not None:
            e["stage"] = stage
            e["stage_ts"] = time.time()
            if route:
                e["route"] = route


def req_mark_connect(sid: str) -> None:
    with _STATE_LOCK:
        e = REQS_ACTIVE.get(sid)
        if e is not None:
            e["connect_ms"] = int((time.time() - e["start"]) * 1000)


def req_mark_up(sid: str) -> None:
    with _STATE_LOCK:
        e = REQS_ACTIVE.get(sid)
        if e is not None:
            e["up_first_ms"] = int((time.time() - e["start"]) * 1000)


def req_mark_e2e(sid: str) -> None:
    with _STATE_LOCK:
        e = REQS_ACTIVE.get(sid)
        if e is not None:
            e["e2e_first_ms"] = int((time.time() - e["start"]) * 1000)


def req_progress(sid: str, n: int) -> None:
    """流式传输中累加已发字节（面板在途行看进度用）。"""
    with _STATE_LOCK:
        e = REQS_ACTIVE.get(sid)
        if e is not None:
            e["sent"] += n


def req_finish(sid: str, ok: bool, error: str = "", sent: int = 0,
               outcome: str = "") -> None:
    global _recent_dirty
    now = time.time()
    with _STATE_LOCK:
        e = REQS_ACTIVE.pop(sid, None)
        if e is None:
            return
        REQS_RECENT.appendleft({
            "sid": sid, "at": _stamp_full(), "at_ms": int(now * 1000),
            "method": e["method"], "path": e["path"],
            "model": e["model"], "client_model": e.get("client_model") or e["model"],
            "account": e.get("account") or "", "route": e["route"],
            "session": e.get("session") or "",
            "outcome": outcome or ("ok" if ok else "error"),
            "total_s": round(now - e["start"], 2),
            "first_ms": e["e2e_first_ms"], "up_ms": e["up_first_ms"],
            "bytes": sent, "error": (error or "")[:300],
            "size": int(e.get("size") or 0),
            "prompt_tokens": e.get("prompt_tokens"),
            "cached_tokens": e.get("cached_tokens"),
            "completion_tokens": e.get("completion_tokens"),
        })
        _recent_dirty = True
    save_recent()


def req_oneshot(method: str, path: str, model: str, route: str,
                ok: bool, error: str) -> None:
    """建 sid 前就失败的请求（请求体坏/禁用节点无候选）：直接记一笔最近记录。"""
    global REQ_SEQ, _recent_dirty
    with _STATE_LOCK:
        REQ_SEQ += 1
        REQS_RECENT.appendleft({
            "sid": str(REQ_SEQ), "at": _stamp_full(), "at_ms": int(time.time() * 1000),
            "method": method, "path": path[:120],
            "model": (model or "")[:60], "client_model": (model or "")[:60], "account": "",
            "route": route,
            "outcome": "ok" if ok else "error",
            "total_s": 0, "first_ms": None, "up_ms": None,
            "bytes": 0, "error": (error or "")[:300],
        })
        _recent_dirty = True
    save_recent()


def reqs_snapshot():
    now = time.time()
    with _STATE_LOCK:
        active = [
            {
                "sid": e["sid"], "method": e["method"], "path": e["path"],
                "model": e["model"], "route": e["route"], "stage": e["stage"],
                "elapsed_s": round(now - e["start"], 1),
                "stuck_s": round(now - e["stage_ts"], 1),
                "connect_ms": e["connect_ms"],
                "up_first_ms": e["up_first_ms"],
                "e2e_first_ms": e["e2e_first_ms"], "sent": e["sent"],
                "size": int(e.get("size") or 0),
            }
            for e in sorted(REQS_ACTIVE.values(), key=lambda x: x["start"])
        ]
        recent = list(REQS_RECENT)
    return {"active": active, "recent": recent}


def node_blocked(name: str) -> bool:
    """muse 禁用节点判断（香港/台湾出口不可用）。"""
    if not name:
        return False
    low = name.lower()
    return any(k in low for k in BLOCK_KEYWORDS)


def log(msg: str) -> None:
    import datetime
    ts = datetime.datetime.now().strftime("%H:%M:%S")
    print(f"{ts} {msg}", file=sys.stderr, flush=True)


def note_error(path: str, route: str, msg: str) -> None:
    import datetime
    LAST.update(
        time=datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        route=route,
        path=path,
        error=msg,
    )


# ---------------- mihomo 控制口 ----------------
def ctl_secret() -> str:
    sec = os.environ.get("MUSE_PROXY_CTL_SECRET")
    if sec:
        return sec
    try:
        with open(CTL_SECRET_FILE) as f:
            return f.read().strip()
    except Exception:
        return ""


def ctl_call(path: str, payload=None):
    host, port = (CTL.split(":") + ["9097"])[:2]
    url = f"http://{host}:{port}{urllib.parse.quote(path, safe='/')}"
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, method="PUT" if data is not None else "GET")
    if data is not None:
        req.add_header("Content-Type", "application/json")
    sec = ctl_secret()
    if sec:
        req.add_header("Authorization", f"Bearer {sec}")
    with urllib.request.urlopen(req, timeout=3) as r:
        raw = r.read()
        return json.loads(raw.decode()) if raw else {}


def ctl_request(method: str, raw_path: str, payload=None, timeout: int = 5):
    """带查询串的控制口调用（raw_path 里的 ?&= 不转义，给 delay 测速用）。"""
    host, port = (CTL.split(":") + ["9097"])[:2]
    url = f"http://{host}:{port}{raw_path}"
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    if data is not None:
        req.add_header("Content-Type", "application/json")
    sec = ctl_secret()
    if sec:
        req.add_header("Authorization", f"Bearer {sec}")
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read()
        return json.loads(raw.decode()) if raw else {}


def find_group():
    """找出真正承载 muse 流量的策略组：先看活跃连接链路，再退回按候选节点推断。"""
    try:
        conns = (ctl_call("/connections") or {}).get("connections") or []
        for c in conns:
            host = str((c.get("metadata") or {}).get("host") or "")
            chains = c.get("chains") or []
            if CFG["upstream"] in host and len(chains) >= 2:
                return chains[-1]
    except Exception:
        pass

    try:
        proxies = (ctl_call("/proxies") or {}).get("proxies") or {}
    except Exception as e:
        log(f"换节点跳过：控制口 {CTL} 不可达({e})")
        return None
    for name, p in proxies.items():
        if p.get("type") != "Selector" or name == "GLOBAL":
            continue
        alln = p.get("all") or []
        now = p.get("now")
        if now in (None, "", "DIRECT", "REJECT", "GLOBAL"):
            continue
        if len([n for n in PREFERRED_NODES if n in alln]) < 2:
            continue
        return name
    return None


def current_group(force: bool = False):
    """返回 (策略组, 当前节点)。force=True 时同步问控制口（仅换节点等低频操作用）。"""
    if not force:
        return GROUP["group"], GROUP["now"]
    group = find_group()
    node = ""
    if group:
        try:
            node = (ctl_call(f"/proxies/{group}") or {}).get("now") or ""
        except Exception:
            node = ""
    with _STATE_LOCK:
        GROUP.update(ts=time.time(), group=group or "", now=node)
    return GROUP["group"], GROUP["now"]


def switch_node(exclude=()) -> str:
    """换到候选节点里优先级最高、且不是当前所用、且不在禁用列表的那个。返回新节点名或空串。"""
    if not AUTOSWITCH:
        return ""
    group, now = current_group(force=True)
    if not group:
        log("换节点跳过：找不到承载 muse 的策略组（控制口不可达或组内没有候选节点）")
        return ""
    try:
        alln = (ctl_call(f"/proxies/{group}") or {}).get("all") or []
    except Exception as e:
        log(f"换节点跳过：读组 {group} 失败({e})")
        return ""
    for node in PREFERRED_NODES:
        if node not in alln or node == now or node in exclude:
            continue
        if node_blocked(node):  # 双保险：候选里混进香港/台湾也不用
            continue
        try:
            ctl_call(f"/proxies/{group}", {"name": node})
            log(f"换节点 {group}: {now} → {node}")
            with _STATE_LOCK:
                GROUP.update(ts=time.time(), group=group, now=node)
            return node
        except Exception as e:
            log(f"换节点 {node} 失败：{e}")
    return ""


# ---------------- 后台探活（与主流程隔离） ----------------
def probe_once(ctx) -> tuple:
    """做一次 CONNECT+TLS 握手，不发业务请求。只由后台线程调用。"""
    if not CFG["proxy"]:
        return True, "未配置 MUSE_PROXY_HTTP，跳过探活"
    host, port = (CFG["proxy"].split(":") + ["7897"])[:2]
    conn = None
    try:
        conn = http.client.HTTPSConnection(host, int(port), timeout=PREFLIGHT_TIMEOUT, context=ctx)
        conn.set_tunnel(CFG["upstream"], 443)
        conn.connect()
        return True, ""
    except Exception as e:
        return False, f"{e.__class__.__name__}: {e}"
    finally:
        try:
            if conn:
                conn.close()
        except Exception:
            pass


def refresh_group_cache() -> tuple:
    """刷新策略组/节点缓存，只由后台线程与换节点调用。返回 (group, now)。"""
    group = find_group()
    node = ""
    if group:
        try:
            node = (ctl_call(f"/proxies/{group}") or {}).get("now") or ""
        except Exception:
            node = ""
    with _STATE_LOCK:
        GROUP.update(ts=time.time(), group=group or "", now=node)
    return GROUP["group"], GROUP["now"]


def prober_loop():
    """后台线程：定时探活 + 刷新组缓存，只在状态变化/失败时打日志。"""
    import datetime
    ctx = ssl.create_default_context()
    last_ok, last_node = True, ""
    while True:
        try:
            ok, err = probe_once(ctx)
            group, now = refresh_group_cache()
            runs_fail = False
            with _STATE_LOCK:
                PROBE.update(ts=time.time(), ok=ok, err=err)
                PROBER["runs"] += 1
                PROBER["last_run"] = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                if not ok:
                    PROBER["failures"] += 1
                    runs_fail = True
            if not ok:
                log(f"后台探活失败({err})，主流程命中时会换节点")
            elif not last_ok:
                log("后台探活恢复，节点可用")
            if node_blocked(now) and now != last_node:
                log(f"后台发现当前节点 {now} 已禁用（香港/台湾不可用于 muse），下次 muse 请求会自动换走")
            last_ok, last_node = ok, now
        except Exception as e:
            log(f"后台探活异常：{e.__class__.__name__}: {e}")
        time.sleep(PROBE_INTERVAL)


# ---------------- 语义判断 ----------------
def is_region_error(raw: bytes) -> bool:
    t = raw.decode("utf-8", "replace").lower()
    return "regionerror" in t or "not available in your country" in t


def explain_upstream(status: int, raw: bytes) -> str:
    """把上游状态码翻成人能看懂的原因，直接出现在对话里。"""
    text = raw.decode("utf-8", "replace").strip()
    detail = ""
    code = ""
    try:
        data = json.loads(text)
        err = data.get("error") if isinstance(data, dict) else None
        if isinstance(err, dict):
            code = str(err.get("code") or err.get("type") or "")
            detail = str(err.get("message") or "")
        elif isinstance(err, str):
            detail = err
        if not detail and isinstance(data, dict):
            detail = str(data.get("message") or data.get("detail") or "")
    except Exception:
        detail = text
    blob = f"{code} {detail}".lower()
    region = "region" in blob or "not available in your country" in blob

    if status == 401:
        why, hint = "Go key 失效或订阅异常", "；去 OpenCode Console 重建 API key"
    elif status == 403 and region:
        why, hint = "当前节点出口地区不被 muse 接受（RegionError）", "；自动换节点也没成功，去 Verge 手动换：美国01 → 伦敦01 → 新加坡专线01"
    elif status == 403:
        why, hint = "上游拒绝访问", ""
    elif status == 404:
        why, hint = "接口路径不存在", ""
    elif status == 429:
        why, hint = "限流或超量", "；查 opencode console 用量，或等窗口重置"
    elif 500 <= status < 600:
        why, hint = "上游服务故障", "；稍后重试，或换节点"
    elif status == 400:
        why, hint = "请求被上游拒绝", ""
    else:
        why, hint = "上游返回异常", ""

    tail = f"：{detail[:200]}" if detail else ""
    return f"muse 上游 {status} {why}{hint}{tail}"


def explain_step_upstream(status: int, raw: bytes) -> str:
    """把 step 上游错误翻成 OpenChamber 能直接显示的原因。"""
    text = raw.decode("utf-8", "replace").strip()
    detail = ""
    try:
        data = json.loads(text)
        if isinstance(data, dict):
            err = data.get("error")
            if isinstance(err, dict):
                detail = str(err.get("message") or err.get("detail") or err.get("code") or "")
            elif isinstance(err, str):
                detail = err
            detail = detail or str(data.get("message") or data.get("detail") or "")
    except Exception:
        detail = text
    reasons = {
        400: "请求被 Step 上游拒绝",
        401: "Step OAuth 无效或已过期",
        403: "Step 上游拒绝访问",
        404: "Step 接口或模型不存在",
        429: "Step 限流或活动额度不足",
    }
    why = reasons.get(status, "Step 上游服务异常" if status >= 500 else "Step 上游返回异常")
    tail = f"：{detail[:500]}" if detail else ""
    return f"step 上游 {status} {why}{tail}"


# ---------------- 协议转换（go 线 QW 网关 / stepcode 反代专用） ----------------
# opencode 按模型能力选协议：qwen3.8-flash 走 Anthropic /messages，部分走 OpenAI /responses；
# QW 网关与 stepcode 上游只懂 OpenAI /chat/completions。这里把前两者译成 chat 形状再走原链路，
# 回包译回客户端要的形状。只覆盖编码助手常用子集（文本/图片/工具调用/流式，thinking 块丢弃）；
# 结构不支持就 ValueError调用方转 400（绝不默默走原生扣费）。
#
# Responses 多轮注意：客户端可能只发增量 input + previous_response_id，
# 而 chat 上游无状态。这里按 response id 在内存里续 transcript（LRU只存消息不存密钥），
# id 对不上就按现有 input 继续（降级不断连）。

_RESP_STORE_MAX = 200
_RESP_STORE_MAX_BYTES = 64 * 1024 * 1024
_RESP_STORE = {}
_RESP_STORE_BYTES = 0
_RESP_STORE_LOCK = threading.Lock()


def _resp_store_put(rid, messages):
    global _RESP_STORE_BYTES
    try:
        size = len(json.dumps(messages, ensure_ascii=False).encode("utf-8"))
    except Exception:
        return
    with _RESP_STORE_LOCK:
        old = _RESP_STORE.pop(rid, None)
        if old is not None:
            _RESP_STORE_BYTES -= old[1]
        _RESP_STORE[rid] = (messages, size)
        _RESP_STORE_BYTES += size
        while (len(_RESP_STORE) > _RESP_STORE_MAX or _RESP_STORE_BYTES > _RESP_STORE_MAX_BYTES) and _RESP_STORE:
            oldest = next(iter(_RESP_STORE))
            _, s = _RESP_STORE.pop(oldest)
            _RESP_STORE_BYTES -= s


def _resp_store_get(rid):
    e = _RESP_STORE.get(rid)
    return e[0] if isinstance(e, tuple) and isinstance(e[0], list) else None


def _store_transcript(rid, req_messages, chat_msg):
    """把一次完整问答存起来供 previous_response_id 续接。"""
    if not rid or not isinstance(req_messages, list):
        return
    try:
        text = chat_msg.get("content") if isinstance(chat_msg, dict) and isinstance(chat_msg.get("content"), str) else ""
        am = {"role": "assistant"}
        if text:
            am["content"] = text
        calls = []
        if isinstance(chat_msg, dict):
            for tc in chat_msg.get("tool_calls") or []:
                if not isinstance(tc, dict):
                    continue
                fn = tc.get("function") or {}
                calls.append({
                    "id": tc.get("id") or "",
                    "type": "function",
                    "function": {
                        "name": fn.get("name") or "",
                        "arguments": fn.get("arguments") if isinstance(fn.get("arguments"), str) else "{}",
                    },
                })
        if calls:
            am["tool_calls"] = calls
        if len(am) > 1:
            _resp_store_put(rid, list(req_messages) + [am])
    except Exception:
        pass


def _chat_text_of_anthropic(content):
    if isinstance(content, str):
        return content
    if not isinstance(content, list):
        return ""
    parts = []
    for b in content:
        if not isinstance(b, dict):
            continue
        if b.get("type") == "text":
            parts.append(b.get("text") or "")
        elif b.get("type") == "tool_result":
            parts.append(_chat_text_of_anthropic(b.get("content")))
    return "".join(parts)


def anthropic_to_chat(body):
    """Anthropic Messages → OpenAI Chat Completions。"""
    if not isinstance(body, dict):
        raise ValueError("请求体不是对象")
    msgs = body.get("messages")
    if not isinstance(msgs, list):
        raise ValueError("缺少 messages 数组")
    out = {"model": body.get("model"), "messages": [], "stream": bool(body.get("stream", False))}
    sys = body.get("system")
    if isinstance(sys, str):
        if sys:
            out["messages"].append({"role": "system", "content": sys})
    elif isinstance(sys, list):
        t = "".join(b.get("text") or "" for b in sys if isinstance(b, dict) and b.get("type") == "text")
        if t:
            out["messages"].append({"role": "system", "content": t})
    elif sys is not None:
        raise ValueError("system 须是字符串或文本块数组")
    for m in msgs:
        if not isinstance(m, dict):
            continue
        role = m.get("role")
        content = m.get("content")
        if role == "user":
            if isinstance(content, str):
                out["messages"].append({"role": "user", "content": content})
                continue
            if not isinstance(content, list):
                raise ValueError("user content 须是字符串或数组")
            # text / image / tool_result 混排（Anthropic 常见写法）：按序拆成
            # user 文本消息和 tool 消息因为 OpenAI 不允许 tool_result 混在 user 里。
            # 连续 text 合并成一条；image 单独成条（OpenAI 数组形式）；tool_result 各自成 tool 消息。
            # 相对顺序保持不变。
            cur_text = []
            def _flush_text():
                if cur_text:
                    out["messages"].append({"role": "user", "content": "".join(cur_text)})
                    del cur_text[:]
            for b in content:
                if not isinstance(b, dict):
                    continue
                t = b.get("type")
                if t == "text":
                    if b.get("text"):
                        cur_text.append(b["text"])
                elif t == "image":
                    _flush_text()
                    src = b.get("source") or {}
                    if src.get("type") == "base64":
                        out["messages"].append({"role": "user", "content": [{
                            "type": "image_url", "image_url": {
                                "url": "data:%s;base64,%s" % (src.get("media_type") or "image/jpeg", src.get("data") or "")}}]})
                    elif src.get("type") == "url":
                        out["messages"].append({"role": "user", "content": [{
                            "type": "image_url", "image_url": {"url": src.get("url") or ""}}]})
                    else:
                        raise ValueError("不支持的 image source（只支持 base64/url）")
                elif t == "tool_result":
                    _flush_text()
                    out["messages"].append({
                        "role": "tool",
                        "tool_call_id": b.get("tool_use_id") or "",
                        "content": _chat_text_of_anthropic(b.get("content")),
                    })
                elif t in ("thinking", "redacted_thinking"):
                    continue
                else:
                    raise ValueError("user 不支持块类型：%s" % (t,))
            _flush_text()
        elif role == "assistant":
            if isinstance(content, str):
                blocks = [{"type": "text", "text": content}]
            elif isinstance(content, list):
                blocks = content
            else:
                raise ValueError("assistant content 须是字符串或数组")
            texts = []
            calls = []
            for b in blocks:
                if not isinstance(b, dict):
                    continue
                t = b.get("type")
                if t == "text":
                    texts.append(b.get("text") or "")
                elif t == "tool_use":
                    calls.append({
                        "id": b.get("id") or "",
                        "type": "function",
                        "function": {
                            "name": b.get("name") or "",
                            "arguments": json.dumps(b.get("input") if isinstance(b.get("input"), (dict, list)) else {}, ensure_ascii=False),
                        },
                    })
                elif t in ("thinking", "redacted_thinking"):
                    continue
                else:
                    raise ValueError("assistant 不支持块类型：%s" % (t,))
            am = {"role": "assistant"}
            if texts:
                am["content"] = "".join(texts)
            if calls:
                am["tool_calls"] = calls
            if len(am) > 1:
                out["messages"].append(am)
        elif role == "system":
            # 客户端有时把 system 放在 messages 里（Anthropic 原生是独立 system 字段）。
            # 原来这里直接抛「不支持 role：system」，整条请求 400 —— 带历史/带指令的
            # 请求全被拒，OpenCode 侧表现为反复失败重试。
            txt = content if isinstance(content, str) else _chat_text_of_anthropic(content)
            if txt:
                out["messages"].append({"role": "system", "content": txt})
        else:
            raise ValueError("不支持 role：%s" % (role,))
    tools = body.get("tools")
    if isinstance(tools, list) and tools:
        ct = []
        for t in tools:
            if not isinstance(t, dict) or "name" not in t or "input_schema" not in t:
                raise ValueError("不支持的 tool 定义（只支持 input_schema 函数工具）")
            ct.append({"type": "function", "function": {
                "name": t["name"], "description": t.get("description") or "", "parameters": t["input_schema"]}})
        out["tools"] = ct
    tc = body.get("tool_choice")
    if isinstance(tc, dict):
        tt = tc.get("type", "auto")
        if tt == "auto":
            out["tool_choice"] = "auto"
        elif tt == "none":
            out["tool_choice"] = "none"
        elif tt == "any":
            out["tool_choice"] = "required"
        elif tt == "tool":
            out["tool_choice"] = {"type": "function", "function": {"name": tc.get("name") or ""}}
        else:
            raise ValueError("不支持 tool_choice：%s" % (tt,))
    if body.get("temperature") is not None:
        out["temperature"] = body["temperature"]
    if body.get("top_p") is not None:
        out["top_p"] = body["top_p"]
    if body.get("max_tokens") is not None:
        out["max_tokens"] = body["max_tokens"]
    if isinstance(body.get("user"), str):
        out["user"] = body["user"]
    return out


def _cached_of(u):
    """从 chat usage 里取缓存命中 token 数（两种形状都兼容）。"""
    if not isinstance(u, dict):
        return 0
    for k in ("cache_read_input_tokens", "cached_tokens"):
        v = u.get(k)
        if isinstance(v, (int, float)) and v:
            return int(v)
    for key in ("prompt_tokens_details", "input_tokens_details"):
        det = u.get(key)
        if isinstance(det, dict):
            v = det.get("cached_tokens")
            if isinstance(v, (int, float)) and v:
                return int(v)
    return 0


def _anthropic_usage(u):
    """Anthropic 口径：input_tokens 只算未命中的新增，命中单列，总量为两者之和。"""
    u = u if isinstance(u, dict) else {}
    total = u.get("prompt_tokens") or u.get("input_tokens") or 0
    cr = _cached_of(u)
    out = {"input_tokens": max(0, int(total) - cr),
           "output_tokens": int(u.get("completion_tokens") or u.get("output_tokens") or 0)}
    if cr:
        out["cache_read_input_tokens"] = cr
    return out


def _responses_usage(u):
    """Responses 口径：input_tokens 含全部 prompt，命中放 input_tokens_details。"""
    u = u if isinstance(u, dict) else {}
    total = int(u.get("prompt_tokens") or u.get("input_tokens") or 0)
    out = {"input_tokens": total,
           "output_tokens": int(u.get("completion_tokens") or u.get("output_tokens") or 0),
           "total_tokens": int(u.get("total_tokens") or (total + int(u.get("completion_tokens") or 0)))}
    cr = _cached_of(u)
    if cr:
        out["input_tokens_details"] = {"cached_tokens": cr}
    return out


def chat_to_anthropic(resp, req_model):
    """OpenAI Chat Completions（非流式）→ Anthropic Messages。"""
    if not isinstance(resp, dict):
        raise ValueError("上游回包不是对象")
    ch = (resp.get("choices") or [{}])[0]
    if not isinstance(ch, dict):
        ch = {}
    msg = ch.get("message") or {}
    if not isinstance(msg, dict):
        msg = {}
    content = []
    text = msg.get("content") or msg.get("refusal") or ""
    if isinstance(text, str) and text:
        content.append({"type": "text", "text": text})
    for tc in msg.get("tool_calls") or []:
        if not isinstance(tc, dict):
            continue
        fn = tc.get("function") or {}
        try:
            inp = json.loads(fn.get("arguments") or "{}")
        except Exception:
            inp = {}
        content.append({"type": "tool_use", "id": tc.get("id") or "",
                        "name": fn.get("name") or "", "input": inp if isinstance(inp, dict) else {}})
    fr = ch.get("finish_reason")
    stop = {"stop": "end_turn", "length": "max_tokens", "tool_calls": "tool_use",
            "content_filter": "stop", "function_call": "tool_use"}.get(fr, "end_turn")
    u = resp.get("usage") or {}
    return {
        "id": resp.get("id") if isinstance(resp.get("id"), str) else "",
        "type": "message", "role": "assistant", "model": req_model,
        "content": content, "stop_reason": stop, "stop_sequence": None,
        "usage": _anthropic_usage(u),
    }


def _responses_text_of(c):
    if isinstance(c, str):
        return c
    if not isinstance(c, list):
        return ""
    parts = []
    for p in c:
        if not isinstance(p, dict):
            continue
        if p.get("type") in ("input_text", "output_text"):
            parts.append(p.get("text") or "")
        elif p.get("type") == "refusal":
            parts.append(p.get("refusal") or "")
    return "".join(parts)


def responses_to_chat(body):
    """OpenAI Responses → OpenAI Chat Completions（previous_response_id 靠内存 transcript 续接）。"""
    if not isinstance(body, dict):
        raise ValueError("请求体不是对象")
    out = {"model": body.get("model"), "messages": [], "stream": bool(body.get("stream", False))}
    ins = body.get("instructions")
    if isinstance(ins, str) and ins:
        out["messages"].append({"role": "system", "content": ins})
    prev = body.get("previous_response_id")
    if isinstance(prev, str) and prev:
        hist = _resp_store_get(prev)
        # 客户端有两种写法：①只发增量 input + previous_response_id；②发全量历史同时带 id。
        #  indiscriminately 拼 transcript 会让第②种把历史算两遍（实测 input_tokens 直接翻倍：
        #  4034 → 8051），既多扣额度也变慢。判据：input 里已经出现 assistant / function_call*
        #  就说明它自带历史，不再拼接。
        self_contained = any(
            isinstance(it, dict) and (
                it.get("type") in ("function_call", "function_call_output")
                or (it.get("type", "message") == "message" and it.get("role") == "assistant")
            )
            for it in (body.get("input") if isinstance(body.get("input"), list) else [])
        )
        if hist and not self_contained:
            out["messages"].extend(hist)
    inp = body.get("input", [])
    items = [{"role": "user", "content": inp}] if isinstance(inp, str) else inp
    if not isinstance(items, list):
        raise ValueError("input 须是字符串或数组")
    for it in items:
        if not isinstance(it, dict):
            raise ValueError("input 项须是对象")
        ty = it.get("type", "message")
        if ty == "message":
            role = it.get("role", "user")
            if role == "developer":
                role = "system"
            if role not in ("user", "assistant", "system"):
                raise ValueError("不支持 role：%s" % (role,))
            out["messages"].append({"role": role, "content": _responses_text_of(it.get("content"))})
        elif ty == "function_call_output":
            out["messages"].append({
                "role": "tool",
                "tool_call_id": it.get("call_id") or it.get("id") or "",
                "content": _responses_text_of(it.get("output")),
            })
        elif ty == "function_call":
            args = it.get("arguments")
            out["messages"].append({
                "role": "assistant", "content": "",
                "tool_calls": [{
                    "id": it.get("call_id") or it.get("id") or "",
                    "type": "function",
                    "function": {
                        "name": it.get("name") or "",
                        "arguments": args if isinstance(args, str) else json.dumps(args if args is not None else {}, ensure_ascii=False),
                    },
                }],
            })
        elif ty == "reasoning":
            continue
        else:
            raise ValueError("不支持 input 项：%s" % (ty,))
    tools = body.get("tools")
    if isinstance(tools, list) and tools:
        ct = []
        for t in tools:
            if not isinstance(t, dict) or t.get("type") != "function":
                raise ValueError("只支持 function 工具")
            ct.append({"type": "function", "function": {
                "name": t.get("name"), "description": t.get("description") or "",
                "parameters": t.get("parameters") if isinstance(t.get("parameters"), dict) else {}}})
        out["tools"] = ct
    tc = body.get("tool_choice")
    if tc in ("auto", "none", "required") or isinstance(tc, dict):
        out["tool_choice"] = tc
    if body.get("temperature") is not None:
        out["temperature"] = body["temperature"]
    if body.get("top_p") is not None:
        out["top_p"] = body["top_p"]
    if body.get("max_output_tokens") is not None:
        out["max_tokens"] = body["max_output_tokens"]
    return out


def chat_to_responses(resp, req_model):
    """OpenAI Chat Completions（非流式）→ OpenAI Responses。"""
    if not isinstance(resp, dict):
        raise ValueError("上游回包不是对象")
    ch = (resp.get("choices") or [{}])[0]
    if not isinstance(ch, dict):
        ch = {}
    msg = ch.get("message") or {}
    if not isinstance(msg, dict):
        msg = {}
    rid = resp.get("id") if isinstance(resp.get("id"), str) and resp.get("id") else "resp_" + uuid.uuid4().hex[:24]
    mid = "msg_" + uuid.uuid4().hex[:24]
    items = [{
        "type": "message", "id": mid, "status": "completed", "role": "assistant",
        "content": [{"type": "output_text", "text": msg.get("content") if isinstance(msg.get("content"), str) else "",
                     "annotations": []}],
    }]
    for tc in msg.get("tool_calls") or []:
        if not isinstance(tc, dict):
            continue
        fn = tc.get("function") or {}
        tid = tc.get("id") or ("call_" + uuid.uuid4().hex[:24])
        items.append({
            "type": "function_call", "id": tid, "call_id": tid,
            "name": fn.get("name") or "",
            "arguments": fn.get("arguments") if isinstance(fn.get("arguments"), str) else "{}",
            "status": "completed",
        })
    u = resp.get("usage") or {}
    created = resp.get("created") if isinstance(resp.get("created"), int) else int(time.time())
    return {
        "id": rid, "object": "response", "created": created,
        "model": req_model, "status": "completed", "output": items,
        "usage": _responses_usage(u),
    }


class _SSEFrames:
    """增量切分 SSE 帧：feed(bytes)->[data段,...]，半包留待下一次。"""

    def __init__(self):
        self.buf = b""

    def feed(self, chunk):
        if isinstance(chunk, str):
            chunk = chunk.encode("utf-8", "replace")
        self.buf += chunk.replace(b"\r\n", b"\n")
        out = []
        while True:
            i = self.buf.find(b"\n\n")
            if i < 0:
                break
            raw = self.buf[:i]
            self.buf = self.buf[i + 2:]
            datas = []
            for line in raw.split(b"\n"):
                line = line.strip()
                if line.startswith(b"data:"):
                    datas.append(line[5:].strip())
            if datas:
                out.append(b"\n".join(datas))
        return out


def _translate_frame(frame, trans, req_model, ctx):
    """一帧 OpenAI SSE data -> [(event名|None, payload)]。返回 [] 表示吞掉（如 [DONE]）。"""
    if frame.strip() == b"[DONE]":
        return []
    try:
        obj = json.loads(frame.decode("utf-8", errors="replace"))
    except Exception:
        return []
    if isinstance(obj, dict) and "error" in obj and not obj.get("choices"):
        e = obj.get("error")
        msg = (e.get("message") if isinstance(e, dict) else str(e)) or "upstream error"
        if trans == "anthropic":
            return [("error", {"type": "error", "error": {"type": "api_error", "message": msg}})]
        return [(None, {"type": "error", "error": {"type": "upstream_error", "code": None,
                                                  "message": msg, "param": None}})]
    if trans == "anthropic":
        return _oai_frame_to_anthropic(obj, req_model, ctx)
    return _oai_frame_to_responses(obj, req_model, ctx)


def _oai_frame_to_anthropic(obj, req_model, ctx):
    evs = []
    # 上游把 usage 放在最后一帧，且那一帧 choices 是空数组（stream_options.include_usage）。
    # 如果只在有 delta 时才处理，这一帧就被丢掉 → 客户端永远拿到 0 token（OpenCode 面板
    # 显示 input=0/无缓存命中，也因此不会累积上下文统计）。这里先把 usage 存起来，
    # 到 message_delta 一并回给客户端。
    _u = obj.get("usage")
    if isinstance(_u, dict) and _u:
        ctx["usage"] = _u
        pw = _u.get("prompt_tokens_details") or {}
        ctx["cache_read"] = (pw.get("cached_tokens") or 0) if isinstance(pw, dict) else 0
    if not ctx.get("started"):
        ctx["started"] = True
        ctx["blocks"] = []
        ctx["text_open"] = False
        ctx["text_idx"] = 0
        ctx["tools"] = {}
        ctx["mid"] = "msg_" + uuid.uuid4().hex[:24]
        evs.append(("message_start", {"type": "message_start", "message": {
            "id": ctx["mid"], "type": "message", "role": "assistant", "model": req_model,
            "content": [], "stop_reason": None, "stop_sequence": None,
            "usage": {"input_tokens": 0, "output_tokens": 0}}}))
    ch = (obj.get("choices") or [{}])[0]
    if not isinstance(ch, dict):
        ch = {}
    delta = ch.get("delta") or {}
    if not isinstance(delta, dict):
        delta = {}
    # 上游真实流是「先出满 reasoning_content，再出 content」。原来只转 content，
    # 导致 max_tokens 偏小时客户端拿到 0 字（思考把预算吃光了），表现为「卡住/空回复」。
    # Anthropic 形状用 thinking 块承载，这里按 reasoning → content 的顺序开块。
    rt = delta.get("reasoning_content")
    if isinstance(rt, str) and rt:
        if ctx.get("text_open") or ctx.get("tools"):
            # 正文块已经开过就忽略后续思考（Qwen 不会再有，防御性处理）
            pass
        else:
            if not ctx.get("think_open"):
                ctx["think_open"] = True
                ctx["think_idx"] = len(ctx["blocks"])
                ctx["blocks"].append("thinking")
                evs.append(("content_block_start", {"type": "content_block_start",
                            "index": ctx["think_idx"],
                            "content_block": {"type": "thinking", "thinking": ""}}))
            evs.append(("content_block_delta", {"type": "content_block_delta",
                        "index": ctx["think_idx"],
                        "delta": {"type": "thinking_delta", "thinking": rt}}))
            ctx["thinking"] = ctx.get("thinking", "") + rt
    t = delta.get("content")
    if isinstance(t, str) and t:
        if not ctx["text_open"]:
            # thinking 块必须先关，Anthropic 要求块按 index 顺序串行
            if ctx.get("think_open"):
                evs.append(("content_block_stop", {"type": "content_block_stop",
                            "index": ctx["think_idx"]}))
                ctx["think_open"] = False
            ctx["text_open"] = True
            ctx["text_idx"] = len(ctx["blocks"])
            ctx["blocks"].append("text")
            evs.append(("content_block_start", {"type": "content_block_start",
                        "index": ctx["text_idx"], "content_block": {"type": "text", "text": ""}}))
        evs.append(("content_block_delta", {"type": "content_block_delta",
                    "index": ctx["text_idx"], "delta": {"type": "text_delta", "text": t}}))
        ctx["text"] = ctx.get("text", "") + t
    for tc in delta.get("tool_calls") or []:
        if not isinstance(tc, dict):
            continue
        idx = tc.get("index", 0)
        try:
            idx = int(idx)
        except Exception:
            idx = 0
        if idx not in ctx["tools"]:
            ctx["tools"][idx] = len(ctx["blocks"])
            ctx["blocks"].append("tool")
            fn = tc.get("function") or {}
            evs.append(("content_block_start", {"type": "content_block_start",
                        "index": ctx["tools"][idx],
                        "content_block": {"type": "tool_use", "id": tc.get("id") or "",
                                          "name": fn.get("name") or "", "input": {}}}))
        bi = ctx["tools"][idx]
        fn = tc.get("function") or {}
        arg = fn.get("arguments")
        if isinstance(arg, str) and arg:
            evs.append(("content_block_delta", {"type": "content_block_delta",
                        "index": bi, "delta": {"type": "input_json_delta", "partial_json": arg}}))
            ctx.setdefault("tool_args", {})
            ctx["tool_args"][bi] = ctx["tool_args"].get(bi, "") + arg
        if isinstance(fn.get("name"), str) and fn.get("name"):
            ctx.setdefault("tool_names", {})[bi] = fn["name"]
        if isinstance(tc.get("id"), str) and tc.get("id"):
            ctx.setdefault("tool_ids", {})[bi] = tc["id"]
    fr = ch.get("finish_reason")
    if fr:
        if ctx.get("think_open"):
            evs.append(("content_block_stop", {"type": "content_block_stop",
                        "index": ctx["think_idx"]}))
            ctx["think_open"] = False
        for bi, _b in enumerate(ctx.get("blocks", [])):
            evs.append(("content_block_stop", {"type": "content_block_stop", "index": bi}))
        ctx["blocks"] = []
        ctx["text_open"] = False
        ctx["tools"] = {}
        ctx["stop"] = {"stop": "end_turn", "length": "max_tokens", "tool_calls": "tool_use",
                       "content_filter": "stop", "function_call": "tool_use"}.get(fr, "end_turn")
    # usage 帧（choices 为空）在 finish_reason 之后才到：拿到它才发 message_delta/message_stop，
    # 这样 input_tokens 与 cache_read_input_tokens 才有真值。
    if ctx.get("stop") and not ctx.get("done") and (obj.get("usage") or not fr):
        evs.extend(_anthropic_finish(ctx))
    return evs


def _anthropic_finish(ctx):
    """发 message_delta（带 usage）+ message_stop，并把 ctx 标记完成。"""
    u = dict(ctx.get("usage") or {})
    # 用 ctx 里记到的缓存命中覆盖（上游 usage 帧本身也可能带）
    if ctx.get("cache_read") and not _cached_of(u):
        u["cache_read_input_tokens"] = ctx["cache_read"]
    usage = _anthropic_usage(u)
    ctx["done"] = True
    return [
        ("message_delta", {"type": "message_delta",
                           "delta": {"stop_reason": ctx.get("stop") or "end_turn",
                                     "stop_sequence": None},
                           "usage": usage}),
        ("message_stop", {"type": "message_stop"}),
    ]


def _translate_eof(trans, req_model, ctx):
    """上游正常结束却没给 finish：补收尾，避免客户端干等。"""
    if not ctx.get("started") or ctx.get("done"):
        return []
    # 上游给了 finish_reason 但 usage 帧没来：这里补最后一帧，别把 stop_reason 丢掉
    if trans == "anthropic" and ctx.get("stop"):
        return _anthropic_finish(ctx)
    if trans == "anthropic":
        evs = []
        if ctx.get("think_open"):
            evs.append(("content_block_stop", {"type": "content_block_stop",
                        "index": ctx["think_idx"]}))
            ctx["think_open"] = False
        for bi, _b in enumerate(ctx.get("blocks", [])):
            evs.append(("content_block_stop", {"type": "content_block_stop", "index": bi}))
        u = dict(ctx.get("usage") or {})
        if ctx.get("cache_read") and not _cached_of(u):
            u["cache_read_input_tokens"] = ctx["cache_read"]
        usage = _anthropic_usage(u)
        evs.append(("message_delta", {"type": "message_delta",
                    "delta": {"stop_reason": "end_turn", "stop_sequence": None},
                    "usage": usage}))
        evs.append(("message_stop", {"type": "message_stop"}))
        ctx["done"] = True
        return evs
    if ctx.get("stop"):
        return _responses_finish(ctx, {}, req_model)
    rid = ctx.get("rid") or ("resp_" + uuid.uuid4().hex[:24])
    out = {"type": "response.completed", "response": {
        "id": rid, "object": "response", "created": int(time.time()),
        "status": "incomplete", "model": req_model, "output": [],
        "usage": {"input_tokens": 0, "output_tokens": 0, "total_tokens": 0}}}
    ctx["done"] = True
    return [("response.completed", out)]


def _oai_frame_to_responses(obj, req_model, ctx):
    evs = []
    if not ctx.get("started"):
        ctx["started"] = True
        ctx["rid"] = obj.get("id") if isinstance(obj.get("id"), str) and obj.get("id") else "resp_" + uuid.uuid4().hex[:24]
        ctx["mid"] = "msg_" + uuid.uuid4().hex[:24]
        ctx["out_idx"] = 0
        ctx["item_open"] = False
        ctx["text"] = ""
        ctx["tools"] = {}
        ctx["tool_order"] = []
        evs.append(("response.created", {"type": "response.created", "response": {
            "id": ctx["rid"], "object": "response", "created": obj.get("created") if isinstance(obj.get("created"), int) else int(time.time()),
            "status": "in_progress", "model": req_model, "output": []}}))
    ch = (obj.get("choices") or [{}])[0]
    if not isinstance(ch, dict):
        ch = {}
    delta = ch.get("delta") or {}
    if not isinstance(delta, dict):
        delta = {}
    t = delta.get("content")
    if isinstance(t, str) and t:
        if not ctx["item_open"]:
            ctx["item_open"] = True
            evs.append(("response.output_item.added", {"type": "response.output_item.added",
                        "output_index": 0, "item": {"type": "message", "id": ctx["mid"],
                                                   "status": "in_progress", "role": "assistant", "content": []}}))
            evs.append(("response.content_part.added", {"type": "response.content_part.added",
                        "item_id": ctx["mid"], "output_index": 0, "content_index": 0,
                        "part": {"type": "output_text", "text": "", "annotations": []}}))
        ctx["text"] = ctx.get("text", "") + t
        evs.append(("response.output_text.delta", {"type": "response.output_text.delta",
                    "item_id": ctx["mid"], "output_index": 0, "content_index": 0, "delta": t}))
    for tc in delta.get("tool_calls") or []:
        if not isinstance(tc, dict):
            continue
        try:
            idx = int(tc.get("index", 0))
        except Exception:
            idx = 0
        if idx not in ctx["tools"]:
            tid = tc.get("id") if isinstance(tc.get("id"), str) and tc.get("id") else "call_%s_%d" % (ctx["rid"][-8:], idx)
            ctx["tools"][idx] = {"tid": tid, "name": "", "args": ""}
            ctx["tool_order"].append(idx)
            oi = len(ctx["tool_order"])
            evs.append(("response.output_item.added", {"type": "response.output_item.added",
                        "output_index": oi, "item": {"type": "function_call", "id": tid, "call_id": tid,
                                                    "name": "", "arguments": "", "status": "in_progress"}}))
        ent = ctx["tools"][idx]
        fn = tc.get("function") or {}
        if isinstance(fn.get("name"), str) and fn.get("name") and not ent["name"]:
            ent["name"] = fn["name"]
        arg = fn.get("arguments")
        if isinstance(arg, str) and arg:
            ent["args"] += arg
            evs.append(("response.function_call_arguments.delta", {"type": "response.function_call_arguments.delta",
                        "item_id": ent["tid"], "output_index": ctx["tool_order"].index(idx) + 1, "delta": arg}))
    fr = ch.get("finish_reason")
    if fr:
        ctx["stop"] = fr
        # 内容块先收尾；response.completed 要等 usage 帧（finish 之后的空 choices 帧）才发，
        # 否则 usage 恒为 0，客户端拿不到 input/cache 统计。
        if ctx.get("item_open"):
            evs.append(("response.output_text.done", {"type": "response.output_text.done",
                        "item_id": ctx["mid"], "output_index": 0, "content_index": 0,
                        "text": ctx.get("text", "")}))
            evs.append(("response.content_part.done", {"type": "response.content_part.done",
                        "item_id": ctx["mid"], "output_index": 0, "content_index": 0,
                        "part": {"type": "output_text", "text": ctx.get("text", ""), "annotations": []}}))
            evs.append(("response.output_item.done", {"type": "response.output_item.done",
                        "output_index": 0, "item": {"type": "message", "id": ctx["mid"],
                                                   "status": "completed", "role": "assistant",
                                                   "content": [{"type": "output_text", "text": ctx.get("text", ""), "annotations": []}]}}))
            ctx["item_open"] = False
        for idx in ctx.get("tool_order", []):
            ent = ctx["tools"][idx]
            oi = ctx["tool_order"].index(idx) + 1
            evs.append(("response.output_item.done", {"type": "response.output_item.done",
                        "output_index": oi, "item": {"type": "function_call", "id": ent["tid"],
                                                    "call_id": ent["tid"], "name": ent["name"],
                                                    "arguments": ent["args"], "status": "completed"}}))
    if ctx.get("stop") and not ctx.get("done") and (obj.get("usage") or not fr):
        evs.extend(_responses_finish(ctx, obj, req_model))
    return evs


def _responses_finish(ctx, obj, req_model):
    """发 response.completed（带 usage）并落 transcript。"""
    u = obj.get("usage") or {}
    tools_out = []
    for idx in ctx.get("tool_order", []):
        ent = ctx["tools"][idx]
        tools_out.append({"type": "function_call", "id": ent["tid"], "call_id": ent["tid"],
                          "name": ent["name"], "arguments": ent["args"], "status": "completed"})
    msg_item = {"type": "message", "id": ctx["mid"], "status": "completed", "role": "assistant",
                "content": [{"type": "output_text", "text": ctx.get("text", ""), "annotations": []}]}
    items = [msg_item] + tools_out
    _ru = _responses_usage(u)
    comp = {"type": "response.completed", "response": {
        "id": ctx["rid"], "object": "response",
        "created": obj.get("created") if isinstance(obj.get("created"), int) else int(time.time()),
        "status": "completed", "model": req_model, "output": items, "usage": _ru}}
    if ctx.get("rid"):
        _store_transcript(ctx["rid"],
                          ctx.get("req_messages") if isinstance(ctx.get("req_messages"), list) else [],
                          {"role": "assistant", "content": ctx.get("text", ""),
                           "tool_calls": [{"id": t["tid"], "type": "function",
                                          "function": {"name": t["name"], "arguments": t["args"]}}
                                         for t in (ctx["tools"][i] for i in ctx.get("tool_order", []))]})
    ctx["done"] = True
    return [("response.completed", comp)]


def forward_translated(handler, conn, resp, trans, req_model, want_stream, sid, t0, req_messages):
    """翻译链路的回包：非流式攒包转换；流式逐帧转换后重发 SSE。"""
    method = handler.command
    path = handler.path
    req_mark_e2e(sid)
    req_stage(sid, "流式传输" if want_stream else "等上游首字节")
    if not want_stream:
        try:
            if conn.sock is not None:
                conn.sock.settimeout(STREAM_IDLE_TIMEOUT)
            raw = resp.read()
        except Exception as e:
            msg = "muse-proxy 读上游回包失败：%s" % (e,)
            log("[%s %s] [sid %s] %s" % (method, path, sid, msg))
            note_error(path, "go-trans", msg)
            req_finish(sid, False, msg)
            handler.send_proxy_error(502, msg)
            return
        try:
            rj = json.loads((raw or b"").decode("utf-8", errors="replace") or "{}")
        except Exception:
            rj = {}
        if resp.status >= 400 or (isinstance(rj, dict) and "error" in rj and not rj.get("choices")):
            msg = ""
            e = rj.get("error") if isinstance(rj, dict) else None
            if isinstance(e, dict):
                msg = e.get("message") or ""
            elif e:
                msg = str(e)
            msg = msg or ("上游 HTTP %s" % resp.status)
            if trans == "anthropic":
                out = {"type": "error", "error": {"type": "api_error", "message": msg}}
            else:
                out = {"type": "invalid_request_error", "code": None, "message": msg, "param": None}
            body_out = json.dumps(out, ensure_ascii=False).encode()
            handler.send_response(resp.status)
            handler.send_header("Content-Type", "application/json; charset=utf-8")
            handler.send_header("Content-Length", str(len(body_out)))
            handler.end_headers()
            try:
                handler.wfile.write(body_out)
                handler.wfile.flush()
            except Exception:
                pass
            note_error(path, "go-trans", msg)
            req_finish(sid, False, msg, sent=len(body_out))
            return
        try:
            if trans == "anthropic":
                out = chat_to_anthropic(rj, req_model)
            else:
                out = chat_to_responses(rj, req_model)
        except Exception as e:
            msg = "muse-proxy 翻译回包失败：%s" % (e,)
            log("[%s %s] [sid %s] %s" % (method, path, sid, msg))
            note_error(path, "go-trans", msg)
            req_finish(sid, False, msg)
            handler.send_proxy_error(502, msg)
            return
        if trans == "responses" and isinstance(out, dict):
            _ch0 = (rj.get("choices") or [{}])[0]
            _cm0 = _ch0.get("message") if isinstance(_ch0, dict) else None
            _store_transcript(out.get("id"), req_messages if isinstance(req_messages, list) else [],
                              _cm0 if isinstance(_cm0, dict) else {})
        body_out = json.dumps(out, ensure_ascii=False).encode()
        handler.send_response(resp.status)
        handler.send_header("Content-Type", "application/json; charset=utf-8")
        handler.send_header("Content-Length", str(len(body_out)))
        handler.end_headers()
        try:
            handler.wfile.write(body_out)
            handler.wfile.flush()
        except Exception:
            pass
        traffic_add(0, len(body_out), False)
        req_finish(sid, True, sent=len(body_out))
        log("[%s %s] [sid %s] 完成 %dB 用时 %.2fs" % (method, path, sid, len(body_out), time.time() - t0))
        return
    handler.send_response(resp.status)
    handler.send_header("Content-Type", "text/event-stream")
    handler.send_header("Cache-Control", "no-cache")
    handler.send_header("Transfer-Encoding", "chunked")
    handler.end_headers()
    try:
        handler.wfile.flush()
    except Exception:
        pass
    parser = _SSEFrames()
    ctx = {"req_messages": req_messages if isinstance(req_messages, list) else []}
    sent = 0
    err = None
    try:
        if conn.sock is not None:
            conn.sock.settimeout(STREAM_IDLE_TIMEOUT)
        while True:
            chunk = resp.read(4096)
            if not chunk:
                break
            for frame in parser.feed(chunk):
                _u_seen = _frame_usage(frame)
                if _u_seen:
                    req_set_usage(sid, _u_seen)
                for ev_name, payload in _translate_frame(frame, trans, req_model, ctx):
                    out = b""
                    if ev_name is not None:
                        out += ("event: %s\n" % ev_name).encode()
                    out += b"data: " + json.dumps(payload, ensure_ascii=False).encode() + b"\n\n"
                    handler.wfile.write(b"%x\r\n%s\r\n" % (len(out), out))
                    handler.wfile.flush()
                    sent += len(out)
                    req_progress(sid, len(out))
        if not ctx.get("done"):
            for ev_name, payload in _translate_eof(trans, req_model, ctx):
                out = b""
                if ev_name is not None:
                    out += ("event: %s\n" % ev_name).encode()
                out += b"data: " + json.dumps(payload, ensure_ascii=False).encode() + b"\n\n"
                handler.wfile.write(b"%x\r\n%s\r\n" % (len(out), out))
                handler.wfile.flush()
                sent += len(out)
                req_progress(sid, len(out))
        # chunked 终止块：不写客户端会一直等（表现为 IncompleteRead）。
        try:
            handler.wfile.write(b"0\r\n\r\n")
            handler.wfile.flush()
        except Exception:
            pass
    except (BrokenPipeError, ConnectionResetError) as e:
        err = "客户端断开(%s)" % e.__class__.__name__
    except Exception as e:
        err = "流中断(%s: %s)" % (e.__class__.__name__, e)
        handler.close_connection = True
        try:
            handler.connection.shutdown(socket.SHUT_RDWR)
        except Exception:
            pass
    finally:
        dur = time.time() - t0
        traffic_add(0, sent, False)
        if err is None:
            req_finish(sid, True, sent=sent)
        elif err.startswith("流中断"):
            req_finish(sid, False, err, sent=sent)
        else:
            req_finish(sid, True, err, sent=sent, outcome="warn")
        if err:
            msg = "muse-proxy %s，已发 %dB 后断开（本轮回复不完整）" % (err, sent)
            log("[%s %s] [sid %s] %s 用时 %.2fs" % (method, path, sid, msg, dur))
            note_error(path, "go-trans", msg)
        else:
            if trans == "responses" and ctx.get("rid"):
                _store_transcript(ctx["rid"], ctx.get("req_messages") or [], {
                    "role": "assistant", "content": ctx.get("text", ""),
                    "tool_calls": [{"id": t["tid"], "type": "function",
                                    "function": {"name": t["name"], "arguments": t["args"]}}
                                   for t in (ctx["tools"][i] for i in ctx.get("tool_order", []))]})
            log("[%s %s] [sid %s] 完成 %dB 用时 %.2fs" % (method, path, sid, sent, dur))


class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "muse-proxy/1.7"

    def log_message(self, fmt, *args):  # 不打印默认访问日志，避免噪音
        return

    # ---------- 异常要能让客户端看见（否则对话里就是一直转圈） ----------
    def send_proxy_error(self, status: int, message: str) -> None:
        payload = json.dumps({
            "error": {
                "type": "muse_proxy_error",
                "code": f"muse_proxy_{status}",
                "message": message,
            }
        }, ensure_ascii=False).encode()
        traffic_add(0, len(payload), False)  # 错误响应体也算下行（路由未知，只记总量）
        try:
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Connection", "close")
            self.end_headers()
            self.wfile.write(payload)
            self.wfile.flush()
        except Exception:
            pass
        self.close_connection = True

    # ---------- 请求体（支持 chunked，否则 body 会被吞） ----------
    def read_body(self) -> bytes:
        te = (self.headers.get("Transfer-Encoding") or "").lower()
        self.connection.settimeout(BODY_READ_TIMEOUT)
        try:
            if "chunked" in te:
                parts = []
                while True:
                    line = self.rfile.readline(65536)
                    if not line:
                        break
                    line = line.strip()
                    if not line:
                        continue
                    try:
                        size = int(line.split(b";")[0], 16)
                    except ValueError:
                        raise ValueError(f"chunk 长度非法: {line[:20]!r}")
                    if size == 0:
                        while True:
                            t = self.rfile.readline(65536)
                            if t in (b"\r\n", b"\n", b""):
                                break
                        break
                    parts.append(self.rfile.read(size))
                    self.rfile.read(2)  # 每块结尾的 CRLF
                return b"".join(parts)
            length = int(self.headers.get("Content-Length") or 0)
            return self.rfile.read(length) if length else b""
        finally:
            self.connection.settimeout(None)

    # ---------- 路由判断 ----------
    @staticmethod
    def wants_proxy(body: bytes) -> bool:
        # 兼容两种写法：全名 muse-...，或带 provider 前缀的 xxx/muse-...
        try:
            data = json.loads(body.decode("utf-8", "replace"))
        except Exception:
            return False
        model = str((data or {}).get("model") or "").lower()
        short = model.split("/")[-1] if model else ""
        return any(model.startswith(p) or short.startswith(p) for p in PROXY_PREFIXES)

    @staticmethod
    def wants_step(body: bytes) -> bool:
        """step-5 / step-3.x-flash（含 stepfun/ 前缀）命中 Step 链路，前者走 step-5 额度，后者转 QW 标准档。"""
        try:
            data = json.loads(body.decode("utf-8", "replace"))
        except Exception:
            return False
        model = str((data or {}).get("model") or "").lower()
        short = model.split("/")[-1] if model else ""
        return model in STEP_PREFIXES or short in STEP_PREFIXES

    @staticmethod
    def is_step_flash(model: str) -> bool:
        """Step Flash 系列（3.5/3.7）是否命中 QW 标准档映射。"""
        m = (model or "").lower()
        short = m.split("/")[-1] if m else ""
        return m in STEP_FLASH_PREFIXES or short in STEP_FLASH_PREFIXES

    @staticmethod
    def wants_go_qwen38(body: bytes) -> bool:
        """go 订阅线 Qwen3.8 Flash：opencode-go/qwen3.8-flash，转 QW 网关 deepseek-flash。"""
        try:
            data = json.loads(body.decode("utf-8", "replace"))
        except Exception:
            return False
        model = str((data or {}).get("model") or "").lower()
        short = model.split("/")[-1] if model else ""
        return model in GO_QWEN38_PREFIXES or short in GO_QWEN38_PREFIXES

    @staticmethod
    def wants_go_step5(body: bytes) -> bool:
        """go 订阅线 step-5：opencode-go/step-5，走 GO_STEP5_ROUTE（qwenwork/workbuddy/stepcode/direct）。"""
        try:
            data = json.loads(body.decode("utf-8", "replace"))
        except Exception:
            return False
        model = str((data or {}).get("model") or "").lower()
        short = model.split("/")[-1] if model else ""
        return model in GO_STEP5_PREFIXES or short in GO_STEP5_PREFIXES

    @staticmethod
    def model_of(body: bytes) -> str:
        """请求体里的模型名（面板实时流程展示用，解析失败返回空）。"""
        try:
            data = json.loads(body.decode("utf-8", "replace"))
            return str((data or {}).get("model") or "")
        except Exception:
            return ""

    # ---------- 健康检查 ----------
    def do_GET(self):
        if self.path == "/__health":
            payload = json.dumps({
                "ok": True,
                "upstream": CFG["upstream"],
                "proxy": CFG["proxy"],
                "muse_prefix": MUSE_PREFIX,
                "model_prefixes": PROXY_PREFIXES,
                "step": {
                    "upstream": STEP_UPSTREAM,
                    "prefixes": STEP_PREFIXES,
                    "flash_prefixes": STEP_FLASH_PREFIXES,
                    "route": STEP5_ROUTE,
                    "note": "stepfun 已废弃 QW 反代（原生 api）；此链路仅遗留兼容",
                    "qw_gateway": QW_GATEWAY,
                    "qw_model": QW_STEP5_MODEL,
                    "qw_flash_model": QW_FLASH_MODEL,
                    "auth_file": STEP_AUTH_FILE,
                    "token_ok": bool(load_step_token()),
                    "client": STEP_CLIENT,
                    "client_version": STEP_CLIENT_VERSION,
                    "user_agent": STEP_USER_AGENT,
                    "session_id": STEP_SESSION_ID,
                    "guard": step_guard_snapshot(),
                },
                "go": {
                    "qwen38_prefixes": GO_QWEN38_PREFIXES,
                    "qwen38_route": GO_FLASH_ROUTE,
                    "qwen38_target": (WB_FLASH_MODEL if GO_FLASH_ROUTE == "workbuddy" else QW_FLASH_MODEL),
                    "step5_prefixes": GO_STEP5_PREFIXES,
                    "step5_route": GO_STEP5_ROUTE,
                    "note": "仅拦截POST /chat/completions（QW/stepcode只懂OpenAI协议）；/messages|/responses走原生direct，workbuddy全协议",
                    "qw_gateway": QW_GATEWAY,
                    "qw_step5_model": QW_STEP5_MODEL,
                    "wb_gateway": WB_GATEWAY,
                    "wb_step5_model": WB_STEP5_MODEL,
                },
                "timeouts": {
                    "connect": CONNECT_TIMEOUT,
                    "body": BODY_READ_TIMEOUT,
                    "first_byte": FIRST_BYTE_TIMEOUT,
                    "stream_idle": STREAM_IDLE_TIMEOUT,
                },
                "preflight": {
                    "enabled": PREFLIGHT,
                    "mode": "background",
                    "timeout": PREFLIGHT_TIMEOUT,
                    "interval": PROBE_INTERVAL,
                    "ok": PROBE["ok"],
                    "err": PROBE["err"],
                    "runs": PROBER["runs"],
                    "failures": PROBER["failures"],
                    "last_run": PROBER["last_run"],
                },
                "autoswitch": {
                    "enabled": AUTOSWITCH,
                    "ctl": CTL,
                    "nodes": PREFERRED_NODES,
                    "blocked_keywords": BLOCK_KEYWORDS,
                    "group": GROUP["group"],
                    "now": GROUP["now"],
                    "now_blocked": node_blocked(GROUP["now"]),
                },
                "last_error": LAST,
                "requests": reqs_snapshot(),
                "usage": usage_snapshot(),
                "traffic": traffic_snapshot(),
            }, ensure_ascii=False).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        self.forward("GET")

    def do_POST(self):
        self.forward("POST")

    def do_PUT(self):
        self.forward("PUT")

    def do_DELETE(self):
        self.forward("DELETE")

    def do_PATCH(self):
        self.forward("PATCH")

    # ---------- 本地运维端点 ----------
    def send_local_json(self, status: int, obj) -> None:
        payload = json.dumps(obj, ensure_ascii=False).encode()
        try:
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Connection", "close")
            self.end_headers()
            self.wfile.write(payload)
            self.wfile.flush()
        except Exception:
            pass
        self.close_connection = True

    def handle_switch(self, body: bytes) -> None:
        """POST /__switch {node?}：切到指定节点，或按优先级自动换下一个。"""
        want = ""
        if body:
            try:
                want = str(json.loads(body.decode("utf-8", "replace")).get("node") or "")
            except Exception:
                want = ""
        group, now = current_group(force=True)
        if not group:
            self.send_local_json(502, {"ok": False, "error": "控制口不可达，找不到策略组"})
            return
        if want:
            try:
                alln = (ctl_call(f"/proxies/{group}") or {}).get("all") or []
            except Exception as e:
                self.send_local_json(502, {"ok": False, "error": f"读组失败：{e}"})
                return
            if want not in alln:
                self.send_local_json(400, {"ok": False, "error": f"组 {group} 里没有节点 {want}"})
                return
            if node_blocked(want):
                self.send_local_json(400, {"ok": False, "error": f"节点 {want} 已禁用（香港/台湾不可用于 muse）"})
                return
            try:
                ctl_call(f"/proxies/{group}", {"name": want})
                with _STATE_LOCK:
                    GROUP.update(ts=time.time(), group=group, now=want)
                log(f"手动换节点 {group}: {now} → {want}")
                self.send_local_json(200, {"ok": True, "from": now, "to": want, "group": group})
            except Exception as e:
                self.send_local_json(502, {"ok": False, "error": f"换节点失败：{e}"})
            return
        node = switch_node()
        if node:
            self.send_local_json(200, {"ok": True, "from": now, "to": node, "group": group})
        else:
            self.send_local_json(502, {"ok": False, "error": "没有可用候选节点", "from": now, "group": group})

    def handle_probe_now(self) -> None:
        """POST /__probe-now：同步做一次探活 + 组刷新，立即返回结果。"""
        ctx = ssl.create_default_context()
        t0 = time.time()
        ok, err = probe_once(ctx)
        group, now = refresh_group_cache()
        log(f"手动探活 {'OK' if ok else '失败(' + err + ')'}（{time.time() - t0:.2f}s）")
        self.send_local_json(200 if ok else 502, {
            "ok": ok, "err": err, "group": group, "now": now,
            "blocked": node_blocked(now), "elapsed": round(time.time() - t0, 2),
        })

    # ---------- Clash 刷新：订阅更新 + 全组测速取 TopN ----------
    @staticmethod
    def _is_real_node(name: str) -> bool:
        if not name or name in SKIP_NODES:
            return False
        return not (name.startswith("剩余流量") or name.startswith("套餐到期"))

    def clash_delay(self, name: str):
        """单个节点测速，返回 (name, delay_ms|None)。失败/超时记 None。"""
        q = urllib.parse.quote(name, safe="")
        u = urllib.parse.quote(CLASH_TEST_URL, safe="")
        ms = int(CLASH_TEST_TIMEOUT * 1000)
        try:
            r = ctl_request("GET", f"/proxies/{q}/delay?timeout={ms}&url={u}",
                            timeout=CLASH_TEST_TIMEOUT + 3)
            d = r.get("delay")
            return (name, d if isinstance(d, int) else None)
        except Exception:
            return (name, None)

    def _provider_snapshot(self, providers: dict) -> dict:
        """provider 名 -> (节点数, 名单哈希)，用来判断 PUT 后订阅内容是否真变了。"""
        import hashlib
        snap = {}
        for pname, p in (providers or {}).items():
            names = sorted(str(x.get("name") or "") for x in (p.get("proxies") or []))
            snap[pname] = (len(names), hashlib.md5("|".join(names).encode()).hexdigest()[:12])
        return snap

    def handle_clash_delay(self, body: bytes) -> None:
        """POST /__clash-delay {node?}：只测一个节点（默认当前节点），轻量定时刷新用。"""
        want = ""
        if body:
            try:
                want = str(json.loads(body.decode("utf-8", "replace")).get("node") or "")
            except Exception:
                want = ""
        name = want or GROUP.get("now") or ""
        if not name:
            self.send_local_json(502, {"ok": False, "error": "当前无节点可测"})
            return
        _, delay = self.clash_delay(name)
        if delay is None:
            self.send_local_json(502, {"ok": False, "node": name, "error": "测速失败或超时"})
            return
        log(f"单节点测速 {name} = {delay}ms")
        self.send_local_json(200, {"ok": True, "node": name, "delay_ms": delay})

    def handle_go_backend(self, body: bytes) -> None:
        """POST /__go-backend：切换 go 订阅线 qwen3.8-flash 的后端。

        可选 qwenwork（QW 积分）| workbuddy（WB 积分）。
        两家都接 deepseek：QW 用 deepseek-flash，WB 用 deepseek-v4.1-flash。
        两家都用积分但单价/耐用度差很多，用户要按当时情况在面板直接切。

        切换立即生效（GO_FLASH_ROUTE 是模块级变量，每次请求都读），
        并写回 ~/.config/muse-proxy/env，重启后仍是这个选择。
        """
        global GO_FLASH_ROUTE
        try:
            data = json.loads(body.decode("utf-8", "replace")) if body else {}
        except Exception as e:
            self.send_local_json(400, {"ok": False, "error": "请求体不是合法 JSON：%s" % e})
            return
        want = str((data or {}).get("backend") or "").strip().lower()
        if want == "wb":
            want = "workbuddy"
        if want not in ("qwenwork", "workbuddy"):
            self.send_local_json(400, {"ok": False,
                "error": "只支持 qwenwork | workbuddy（其它档位仍需改 env 重启）"})
            return
        before = GO_FLASH_ROUTE
        GO_FLASH_ROUTE = want
        env_path = os.path.expanduser("~/.config/muse-proxy/env")
        persist = False
        try:
            lines = []
            if os.path.exists(env_path):
                with open(env_path, encoding="utf-8") as f:
                    lines = f.read().splitlines()
            out, hit = [], False
            for ln in lines:
                if ln.strip().startswith("MUSE_PROXY_GO_FLASH_ROUTE="):
                    out.append("MUSE_PROXY_GO_FLASH_ROUTE=" + want)
                    hit = True
                else:
                    out.append(ln)
            if not hit:
                out.append("MUSE_PROXY_GO_FLASH_ROUTE=" + want)
            with open(env_path, "w", encoding="utf-8") as f:
                f.write("\n".join(out) + "\n")
            persist = True
        except Exception as e:
            log("[go-backend] 写 %s 失败（本次已生效，重启会回原值）：%s" % (env_path, e))
        log("[go-backend] qwen3.8-flash 后端 %s → %s（持久化=%s）" % (before, want, persist))
        self.send_local_json(200, {
            "ok": True, "before": before, "now": want, "persisted": persist,
            "upstream": (WB_FLASH_MODEL if want == "workbuddy" else QW_FLASH_MODEL),
            "note": "切换 go 订阅线 qwen3.8-flash 转 deepseek 走哪家；其它模型不受影响。",
        })

    def handle_clash_refresh(self) -> None:
        """POST /__clash-refresh：订阅刷新 + 当前策略组全节点测速，返回最快 TopN。

        步骤：逐个 PUT /providers/proxies/{名} 触发订阅更新（前后对名单做哈希，
        没变化就如实报告，免得 204 误导人）→ 顺手触发一次 clash 自带
        healthcheck（异步，不管结果）→ 对当前组全部真实节点 10 并发打
        delay → 按延迟排序取最快，香港/台湾等禁用节点不进 Top
        （muse 不可用，进去也切不过去）。
        注意：节点内联在 Verge profile 里的，核心 PUT 拉不到新东西，
        那种订阅只能去 Verge 里点更新。
        """
        t0 = time.time()
        try:
            providers = (ctl_request("GET", "/providers/proxies", timeout=8)
                         or {}).get("providers") or {}
        except Exception as e:
            msg = f"控制口 {CTL} 不可达：{e}"
            log(f"Clash 刷新失败：{msg}")
            self.send_local_json(502, {"ok": False, "error": msg})
            return
        before = self._provider_snapshot(providers)
        updated, upd_fail = [], []
        for pname in providers.keys():
            try:
                ctl_request("PUT",
                            f"/providers/proxies/{urllib.parse.quote(pname, safe='')}",
                            timeout=10)
                updated.append(pname)
            except Exception as e:
                upd_fail.append(f"{pname}：{e}")
        # 给核心一点时间做异步拉取，再重读对比名单是否真变了
        time.sleep(3)
        try:
            after_providers = (ctl_request("GET", "/providers/proxies", timeout=8)
                               or {}).get("providers") or {}
        except Exception:
            after_providers = {}
        after = self._provider_snapshot(after_providers)
        changed, same = [], []
        for pname in updated:
            b, a = before.get(pname, (0, "")), after.get(pname, (0, ""))
            if b != a and pname in after:
                changed.append({"name": pname, "before": b[0], "after": a[0]})
            else:
                same.append(pname)
        if changed:
            sub_note = "订阅已更新：" + "、".join(f"{c['name']}{c['before']}→{c['after']}个" for c in changed)
        elif updated:
            sub_note = "订阅内容无变化（源站无更新，或节点内联在 Verge profile 里，只能去 Verge 点更新）"
        else:
            sub_note = ""
        # 触发 clash 自带健康检查（后台异步做，只为刷新它自己的 alive 状态）
        try:
            u = urllib.parse.quote(CLASH_TEST_URL, safe="")
            ctl_request("GET",
                        f"/providers/proxies/default/healthcheck?url={u}&timeout=5000",
                        timeout=5)
        except Exception:
            pass
        group, now = current_group(force=True)
        if not group:
            self.send_local_json(502, {
                "ok": False, "error": "控制口不可达或组内无候选，找不到承载 muse 的策略组",
                "providers_updated": updated, "providers_failed": upd_fail,
                "sub_note": sub_note})
            return
        try:
            alln = (ctl_call(f"/proxies/{group}") or {}).get("all") or []
        except Exception as e:
            self.send_local_json(502, {
                "ok": False, "error": f"读组 {group} 失败：{e}",
                "providers_updated": updated, "providers_failed": upd_fail,
                "sub_note": sub_note})
            return
        candidates = [n for n in alln if self._is_real_node(n)]
        results = []
        if candidates:
            with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
                futs = {ex.submit(self.clash_delay, n): n for n in candidates}
                try:
                    for f in concurrent.futures.as_completed(futs, timeout=90):
                        try:
                            results.append(f.result())
                        except Exception:
                            results.append((futs[f], None))
                except Exception:
                    pass  # 整体超时：有多少算多少
        scored = sorted(((n, d) for n, d in results if d is not None),
                        key=lambda x: x[1])
        failed_n = sum(1 for _, d in results if d is None)
        usable = [(n, d) for n, d in scored if not node_blocked(n)]
        top = [{"name": n, "delay_ms": d, "blocked": False}
               for n, d in usable[:CLASH_TOP_N]]
        # 默认用最快：如果当前节点不是 Top1，自动切过去（只影响新建连接，在途流不受影响）
        switched_to, switch_error = "", ""
        if top:
            want = top[0]["name"]
            if now != want:
                try:
                    ctl_request("PUT",
                                f"/proxies/{urllib.parse.quote(group, safe='')}",
                                {"name": want}, timeout=5)
                    with _STATE_LOCK:
                        GROUP.update(ts=time.time(), group=group, now=want)
                    switched_to = want
                    log(f"Clash 刷新后自动切到最快节点 {group}: {now} → {want}")
                except Exception as e:
                    switch_error = f"{e.__class__.__name__}: {e}"
                    log(f"自动切最快节点 {want} 失败({switch_error})，保持 {now}")
        elapsed = round(time.time() - t0, 1)
        log(f"Clash 刷新完成（{elapsed}s）：{sub_note}；"
            f"测速 {len(results)}/{len(candidates)}，"
            f"Top{len(top)} {', '.join(f'{n} {d}ms' for n, d in usable[:CLASH_TOP_N]) or '无'}"
            f"{'，已切 ' + switched_to if switched_to else ''}")
        self.send_local_json(200, {
            "ok": True, "group": group, "now": switched_to or now,
            "elapsed": elapsed, "providers_updated": updated,
            "providers_failed": upd_fail, "tested": len(results),
            "failed_n": failed_n,
            "blocked_skipped": len(scored) - len(usable),
            "providers_changed": changed, "providers_same": same,
            "sub_note": sub_note, "top": top,
            "switched_to": switched_to, "switch_error": switch_error,
        })

    # ---------- 转发 ----------
    def _open(self, route: str, host: str, ctx):
        """建连(TCP+TLS+可选隧道)。route: proxy 经隧道；*-qwenwork 走 QW 本地网关(按 URL 协议)；
        go-workbuddy 走 WB 本地网关；其余直连 443。"""
        if route == "proxy":
            h, port = (CFG["proxy"].split(":") + ["7897"])[:2]
            conn = http.client.HTTPSConnection(h, int(port), timeout=CONNECT_TIMEOUT, context=ctx)
            conn.set_tunnel(host, 443)
        elif route in ("step-qwenwork", "go-qwenwork"):
            if QW_TLS:
                conn = http.client.HTTPSConnection(QW_HOST, QW_PORT, timeout=CONNECT_TIMEOUT, context=ctx)
            else:
                conn = http.client.HTTPConnection(QW_HOST, QW_PORT, timeout=CONNECT_TIMEOUT)
        elif route == "go-workbuddy":
            if WB_TLS:
                conn = http.client.HTTPSConnection(WB_HOST, WB_PORT, timeout=CONNECT_TIMEOUT, context=ctx)
            else:
                conn = http.client.HTTPConnection(WB_HOST, WB_PORT, timeout=CONNECT_TIMEOUT)
        else:
            conn = http.client.HTTPSConnection(host, 443, timeout=CONNECT_TIMEOUT, context=ctx)
        conn.connect()
        return conn

    @_step_guard
    def forward(self, method: str):
        t0 = time.time()

        # 本地运维端点（只监听 127.0.0.1，给 OpenChamber 插件调的，不转发上游）
        if self.path == "/__switch" and method == "POST":
            try:
                body = self.read_body()
            except Exception as e:
                self.send_proxy_error(400, f"请求体读取失败：{e}")
                return
            self.handle_switch(body)
            return
        if self.path == "/__go-backend" and method == "POST":
            try:
                _b = self.read_body()
            except Exception as e:
                self.send_proxy_error(400, f"请求体读取失败：{e}")
                return
            self.handle_go_backend(_b)
            return
        if self.path == "/__probe-now" and method == "POST":
            self.handle_probe_now()
            return
        if self.path == "/__clash-refresh" and method == "POST":
            self.handle_clash_refresh()
            return
        if self.path == "/__clash-delay" and method == "POST":
            try:
                body = self.read_body()
            except Exception as e:
                self.send_proxy_error(400, f"请求体读取失败：{e}")
                return
            self.handle_clash_delay(body)
            return
        if self.path.startswith("/__"):
            self.send_proxy_error(404, f"未知本地端点：{self.path}")
            return

        try:
            body = self.read_body()
        except Exception as e:
            msg = f"muse-proxy 读取请求体失败（{BODY_READ_TIMEOUT}s 超时或格式错误）：{e}"
            log(f"[{method} {self.path}] {msg}")
            note_error(self.path, "-", msg)
            req_oneshot(method, self.path, "", "-", False, msg)
            self.send_proxy_error(400, msg)
            return

        is_step_path = self.path.startswith(("/step_plan", "/stepfun"))
        is_step_model = self.wants_step(body)
        model = self.model_of(body)
        if is_step_path and method not in ("GET", "HEAD", "OPTIONS") and not is_step_model:
            msg = "本地 step 链路只允许 step-5 / Step Flash（3.5/3.7），已拒绝其他模型"
            log(f"[{method} {self.path}] {msg}（model={model or '-'}）")
            note_error(self.path, "step", msg)
            req_oneshot(method, self.path, model, "step", False, msg)
            self.send_proxy_error(400, msg)
            return
        is_step = is_step_model or is_step_path
        client_model = model  # 客户端请求里写的（会话）模型，面板独立一列
        # go 订阅线（/zen/go）：独立于 stepfun 遗留链路；stepfun 已原生，此处仅处理 go。
        # qwen3.8-flash 固定走 qwenwork 的 deepseek-flash；step-5 走 GO_STEP5_ROUTE 四档。
        is_go_path = self.path.startswith("/zen/go")
        is_go_qwen38 = is_go_path and self.wants_go_qwen38(body)
        is_go_step5 = is_go_path and self.wants_go_step5(body)
        is_go = is_go_qwen38 or is_go_step5
        if is_go:
            is_step = False  # go 线独占，不进 stepfun 遗留分支
        # 协议转换判定（go 线 QW 网关 / stepcode 专用）：opencode 按模型能力选协议
        # （qwen3.8-flash 走 Anthropic /messages，部分走 OpenAI /responses），
        # QW 网关与 stepcode 上游只懂 OpenAI /chat/completions。这里先记下要翻译，
        # 后面把 body 译成 chat 形状再走原链路回包译回客户端要的形状。
        # 译不动就 400（绝不默默走原生扣费）。
        trans = None
        trans_req_model = model
        trans_stream = False
        trans_req_messages = None
        if (is_go_qwen38 or (is_go_step5 and GO_STEP5_ROUTE in ("qwenwork", "stepcode"))) and method == "POST":
            if self.path.endswith("/chat/completions"):
                trans = None
            elif self.path.endswith("/messages"):
                trans = "anthropic"
            elif self.path.endswith("/responses"):
                trans = "responses"
        # 协议门：译不动的形状才走原生 direct（否则上游 404 透回客户端看到 not found）。
        # workbuddy 全协议支持（/messages 已实测 200）保持拦截。
        if trans is None and is_go and method == "POST" and not self.path.endswith("/chat/completions"):
            if is_go_qwen38 or (is_go_step5 and GO_STEP5_ROUTE in ("qwenwork", "stepcode")):
                is_go_qwen38, is_go_step5, is_go = False, False, False
        if trans is not None:
            try:
                _td = json.loads(body.decode("utf-8", errors="replace")) if body else {}
                if trans == "anthropic":
                    _td = anthropic_to_chat(_td)
                else:
                    _td = responses_to_chat(_td)
                trans_req_model = model
                trans_stream = bool(_td.get("stream"))
                if trans_stream:
                    _so = _td.get("stream_options")
                    if not isinstance(_so, dict):
                        _td["stream_options"] = {"include_usage": True}
                    else:
                        _so.setdefault("include_usage", True)
                body = json.dumps(_td, ensure_ascii=False).encode()
                model = str(_td.get("model") or model)
                if isinstance(_td.get("messages"), list):
                    trans_req_messages = _td["messages"]
            except ValueError as _e:
                msg = ("go %s→chat 翻译失败（%s）：该请求结构暂不支持已拒绝未扣费；"
                       "改用 OpenAI /chat/completions 直调或联系维护者补翻译。" % (trans, _e))
                log("[%s %s] %s" % (method, self.path, msg))
                note_error(self.path, "go-trans", msg)
                req_oneshot(method, self.path, model, "go-trans", False, msg)
                self.send_proxy_error(400, msg)
                return
            except Exception as _e:
                msg = ("go %s→chat 翻译异常（%s）：已拒绝未扣费；"
                       "改用 OpenAI /chat/completions 直调或联系维护者补翻译。" % (trans, _e.__class__.__name__))
                log("[%s %s] %s" % (method, self.path, msg))
                note_error(self.path, "go-trans", msg)
                req_oneshot(method, self.path, model, "go-trans", False, msg)
                self.send_proxy_error(400, msg)
                return
        via_proxy = self.wants_proxy(body) and not is_step and not is_go
        # 没配 MUSE_PROXY_HTTP 时不要拿空 host 去 set_tunnel：直接按直连走，
        # 并在启动日志/健康检查里标明「未配置代理」，避免莫名其妙的建连失败。
        if via_proxy and not CFG["proxy"]:
            via_proxy = False
        # step-5 三路：official / stepcode / qwenwork（见文件头 STEP5_ROUTE，遗留兼容）
        is_stepcode = is_step and STEP5_ROUTE == "stepcode"
        gw = STEP5_GW.get(STEP5_ROUTE) if is_step else None
        is_stepgw = gw is not None
        # go 路由解析
        go_route, go_gw, is_go_gw, go_wb = "", None, False, False
        is_go_stepcode = False
        if is_go_qwen38:
            # qwen3.8-flash 才是日常主力（转 deepseek），按 GO_FLASH_ROUTE 选后端
            if GO_FLASH_ROUTE == "workbuddy":
                go_route = "go-workbuddy"
                go_gw = GO_GW.get("workbuddy")
                is_go_gw = go_gw is not None
                go_wb = True
            else:
                go_route = "go-qwenwork"
                go_gw = GO_GW.get("qwenwork")
                is_go_gw = go_gw is not None
        elif is_go_step5:
            if GO_STEP5_ROUTE == "stepcode":
                is_go_stepcode = True
                go_route = "go-stepcode"
            elif GO_STEP5_ROUTE in ("workbuddy",):
                go_route = "go-workbuddy"
                go_gw = GO_GW.get("workbuddy")
                is_go_gw = go_gw is not None
                go_wb = True
            elif GO_STEP5_ROUTE == "direct":
                go_route = "go-direct"
            else:
                go_route = "go-qwenwork"
                go_gw = GO_GW.get("qwenwork")
                is_go_gw = go_gw is not None
        if is_go_stepcode:
            is_stepcode = True  # 复用 stepcode 鉴权/头逻辑（OAuth+指纹直连 api.stepfun.com）
        if is_go:
            route = go_route or "go-direct"
            if is_go_gw and go_gw is not None:
                upstream = go_gw["host"]
            elif is_go_stepcode:
                upstream = STEP_UPSTREAM
            else:
                upstream = CFG["upstream"]
        else:
            route = f"step-{STEP5_ROUTE}" if is_step else ("proxy" if via_proxy else "direct")
            upstream = gw["host"] if is_stepgw else (STEP_UPSTREAM if is_step else CFG["upstream"])
        log(f"[{method} {self.path}] 收到 {len(body)}B → {route}({upstream})")
        traffic_add(len(body), 0, via_proxy)  # 上行：收到请求体即记

        # step 链路：body 先整理（缺才补，不覆盖客户端原值）
        if is_step and method == "POST" and body:
            try:
                _data = json.loads(body.decode("utf-8", "replace"))
                if isinstance(_data, dict) and isinstance(_data.get("messages"), list):
                    # 上游只认裸模型名：stepfun/step-5 → step-5
                    _m = str(_data.get("model") or "")
                    if "/" in _m:
                        _data["model"] = _m.split("/")[-1]
                    if is_stepgw:
                        # 网关只认自己的上游模型名：step-5 走 step-5 额度，Flash 系列转 QW 标准档
                        if self.is_step_flash(_m):
                            _data["model"] = QW_FLASH_MODEL
                        else:
                            _data["model"] = gw["model"]
                    model = str(_data.get("model") or model)  # 日志/健康检查显示真实上游模型名
                    _so = _data.get("stream_options")
                    if not isinstance(_so, dict):
                        _data["stream_options"] = {"include_usage": True}
                    else:
                        _so.setdefault("include_usage", True)
                    body = json.dumps(_data, ensure_ascii=False).encode()
            except Exception:
                pass

        # go 订阅线 body 整理（仅网关/stepcode 路由；direct 原样透传、不碰 body，
        # 保持 opencode-go 全名与原生行为一致）。
        # （GET /models 不进此分支，仍直连透传，模型元数据原样）。
        if is_go and method == "POST" and body and (is_go_gw or is_go_stepcode):
            try:
                _g = json.loads(body.decode("utf-8", "replace"))
                if isinstance(_g, dict) and isinstance(_g.get("messages"), list):
                    _gm = str(_g.get("model") or "")
                    _gshort = _gm.split("/")[-1] if _gm else ""
                    _g["model"] = _gshort or _gm
                    if is_go_gw and go_gw is not None:
                        if is_go_qwen38:
                            # qwen3.8-flash：按当前后端选上游模型名
                            _g["model"] = WB_FLASH_MODEL if go_wb else QW_FLASH_MODEL
                        elif self.is_step_flash(_gshort):
                            _g["model"] = QW_FLASH_MODEL
                        elif go_wb:
                            _g["model"] = WB_STEP5_MODEL
                        else:
                            _g["model"] = QW_STEP5_MODEL
                    # go-stepcode：模型裸名即可（step-5），由 stepcode 头逻辑鉴权
                    model = str(_g.get("model") or model)
                    _so = _g.get("stream_options")
                    if not isinstance(_so, dict):
                        _g["stream_options"] = {"include_usage": True}
                    else:
                        _so.setdefault("include_usage", True)
                    body = json.dumps(_g, ensure_ascii=False).encode()
            except Exception:
                pass

        # 新前门 /stepfun/v1/... → 上游 /v1/...（official 与网关都是 OpenAI 形状）；
        # 网关路线下也做同样剥离。
        up_path = self.path
        if is_step and self.path.startswith("/stepfun"):
            up_path = self.path[len("/stepfun"):] or "/"
        elif is_stepgw and self.path.startswith("/step_plan"):
            up_path = self.path[len("/step_plan"):] or "/"
        elif is_go and self.path.startswith("/zen/go"):
            # go 线经网关/stepcode 时剥掉 /zen/go 前门，直调上游 /v1/...；
            # go-direct 不进此分支（is_go_gw 与 is_go_stepcode 皆假时 up_path 保持原样直连）。
            if is_go_gw or is_go_stepcode:
                up_path = self.path[len("/zen/go"):] or "/"
        if trans is not None:
            # 翻译后的 body 一律走网关 /v1/chat/completions（翻译时已定好形状）。
            up_path = "/v1/chat/completions"

        # 网关路线先 pacing：突发请求按间隔放行，避免并行打爆上游风控。
        if (is_stepgw or is_go_gw) and GW_MIN_INTERVAL > 0:
            with GW_START_LOCK:
                global GW_NEXT_START
                wait = GW_NEXT_START - time.monotonic()
                if wait > 0:
                    time.sleep(wait)
                GW_NEXT_START = time.monotonic() + GW_MIN_INTERVAL

        # 网关路线再做一次 TCP 可达检查，连不上就明说，不让请求干等。
        _tcp_gw, _tcp_label = None, ""
        if is_stepgw:
            _tcp_gw, _tcp_label = gw, f"step-5 当前走 {STEP5_ROUTE} 网关（{gw['url']}）"
        elif is_go_gw and go_gw is not None:
            if go_wb:
                _tcp_gw, _tcp_label = go_gw, f"go-step5 当前走 workbuddy 网关（{go_gw['url']}）"
            else:
                _tcp_gw, _tcp_label = go_gw, f"go 模型当前走 qwenwork 网关（{go_gw['url']}）"
        if _tcp_gw is not None:
            try:
                import socket as _sock
                _s = _sock.create_connection((_tcp_gw["host"], _tcp_gw["port"]), timeout=3)
                _s.close()
            except Exception as e:
                if go_wb:
                    msg = (f"{_tcp_label}，但连不上：{e}。"
                           "先把 wb-gateway 拉起来（systemctl --user start wb-gateway），"
                           "或切路线：~/.config/muse-proxy/env 里加 MUSE_PROXY_GO_STEP5_ROUTE=qwenwork|workbuddy|stepcode|direct 后重启 muse-proxy")
                elif is_go:
                    msg = (f"{_tcp_label}，但连不上：{e}。"
                           "先把 qw-gateway 跑起来，或切路线：~/.config/muse-proxy/env 里改 "
                           "MUSE_PROXY_GO_STEP5_ROUTE=qwenwork|workbuddy|stepcode|direct 后重启 muse-proxy")
                else:
                    msg = (f"{_tcp_label}，但连不上：{e}。"
                           "先把网关跑起来，或切路线：~/.config/muse-proxy/env 里改 "
                           "MUSE_PROXY_STEP5_ROUTE=official|stepcode|qwenwork 后重启 muse-proxy"
                           f"（当前路线网关地址由 {_tcp_gw['env']} 决定）")
                log(f"[{method} {self.path}] {msg}")
                note_error(self.path, route, msg)
                req_oneshot(method, self.path, model, route, False, msg)
                self.send_proxy_error(502, msg)
                return

        ctx = ssl.create_default_context()
        if is_stepcode:
            # step 只走严格白名单，避免把 OpenCode 的 x-client-request-id、
            # x-session-affinity、x-title 等引擎特征头带给上游。
            token = load_step_token()
            if not token:
                msg = ("step 链路缺 token：本机没有 ~/.stepcode/auth.json，"
                       "且环境变量 STEP_PLAN_OAUTH_TOKEN 为空；"
                       "去有 Step Code 的机器上 `step login` 后把 auth.json 拷过来，"
                       "或在 ~/.config/muse-proxy/env 里加 STEP_PLAN_OAUTH_TOKEN=<step.access> 后重启代理")
                log(f"[{method} {self.path}] {msg}")
                note_error(self.path, "step", msg)
                req_oneshot(method, self.path, model, "step", False, msg)
                self.send_proxy_error(500, msg)
                return
            headers = {
                "Host": upstream,
                "Authorization": f"Bearer {token}",
                "User-Agent": STEP_USER_AGENT,
                "x-step-client": STEP_CLIENT,
                "x-step-client-version": STEP_CLIENT_VERSION,
                "x-session-id": STEP_SESSION_ID,
                "Accept": "application/json",
            }
            if body or method in ("POST", "PUT", "PATCH"):
                headers["Content-Type"] = self.headers.get("Content-Type") or "application/json"
        elif is_step or is_go_gw:
            if is_step and STEP5_ROUTE == "official":
                # 官网直连：原样透传客户端的 StepFun Key，只换 Host。
                _drop = {"host", "connection", "proxy-connection", "content-length", "transfer-encoding"}
                headers = {}
                for k, v in self.headers.items():
                    lk = k.lower()
                    if lk in _drop:
                        continue
                    headers[k] = v
                headers["Host"] = upstream
            else:
                # 网关路线：最小白名单，不把客户端 Key 和引擎特征头带给网关；
                # 需要 Key 的网关（如 QW）带自己的 Bearer，wb 本地可信不带。
                _gh = go_gw if is_go_gw and go_gw is not None else gw
                headers = {
                    "Host": _gh["hostheader"],
                    "Accept": "application/json",
                }
                if _gh.get("apikey"):
                    headers["Authorization"] = f"Bearer {_gh['apikey']}"
                if body or method in ("POST", "PUT", "PATCH"):
                    headers["Content-Type"] = self.headers.get("Content-Type") or "application/json"
        else:
            # muse / 直连：原样透传，只换 Host（老行为不变）。
            _drop = {"host", "connection", "proxy-connection", "content-length", "transfer-encoding"}
            headers = {}
            for k, v in self.headers.items():
                lk = k.lower()
                if lk in _drop:
                    continue
                headers[k] = v
            headers["Host"] = upstream
        if body or method in ("POST", "PUT", "PATCH"):
            headers["Content-Length"] = str(len(body))

        # 0) 香港/台湾节点对 muse 不通：当前就是它就先换走，别等上游 403（只读后台缓存，不阻塞）
        if via_proxy and AUTOSWITCH:
            cur = GROUP["now"]
            if node_blocked(cur) and GROUP["group"]:
                log(f"[{method} {self.path}] 当前节点 {cur} 已禁用（香港/台湾不可用于 muse），换走")
                node = switch_node(exclude=(cur,))
                if not node:
                    msg = (f"muse-proxy 当前节点 {cur} 被禁用（香港/台湾出口对 muse 不可用），"
                           "且没有可用候选节点；去 Verge 手动换：美国01 → 伦敦01 → 新加坡专线01")
                    log(f"[{method} {self.path}] {msg}")
                    note_error(self.path, "proxy", msg)
                    req_oneshot(method, self.path, model, "proxy", False, msg)
                    self.send_proxy_error(502, msg)
                    return

        # 1) 节点活性只读后台缓存：坏且新鲜就换，换不动立刻报错；缓存陈旧/未知则乐观直发，
        #    真出问题由下面的建连失败→换节点重试兜住。主流程永不等待探活。
        if via_proxy and PREFLIGHT:
            pok, perr, pts = PROBE["ok"], PROBE["err"], PROBE["ts"]
            if not pok and time.time() - pts < PROBE_INTERVAL * 3:
                node = switch_node()
                if node:
                    log(f"[{method} {self.path}] 后台探活为坏，已换节点 {node}，直接发请求")
                else:
                    msg = (f"muse-proxy 节点探活失败（后台 {PREFLIGHT_TIMEOUT}s 握手：{perr}）："
                           "去 Verge 换节点：美国01 → 伦敦01 → 新加坡专线01")
                    log(f"[{method} {self.path}] {msg}")
                    note_error(self.path, "proxy", msg)
                    req_oneshot(method, self.path, model, "proxy", False, msg)
                    self.send_proxy_error(502, msg)
                    return

        # 2) 发请求；失败或 403 地区限制则换节点重试一次
        attempts = 0
        switched = ""
        oc_session = self.headers.get("x-opencode-session-id") or self.headers.get("x-opencode-session") or ""
        sid = req_begin(method, self.path, model, route, size=len(body), client_model=client_model,
                        session=oc_session)  # 从这里起算一条在用请求；下面所有错误返回前都要先注销
        while True:
            attempts += 1
            stage = "建连" if via_proxy else ("step建连" if is_step else "直连建连")
            req_stage(sid, "建连中", route)
            conn = None
            request_started = False
            try:
                conn = self._open(route, upstream, ctx)
                log(f"[{method} {self.path}] [sid {sid}] 上游已连接({time.time() - t0:.2f}s) "
                    f"{'经' + CFG['proxy'] if via_proxy else (route + '直连:' + upstream if (is_step or is_go) else '直连')}")
                req_mark_connect(sid)
                req_stage(sid, "等上游首字节")
                stage = "等待上游首字节"
                conn.sock.settimeout(FIRST_BYTE_TIMEOUT)
                request_started = True  # 一旦调用 request，就可能已被上游接收，不能再盲重试
                conn.request(method, up_path, body=body or None, headers=headers)
                resp = conn.getresponse()
                req_set_account(sid, resp.getheader("X-Gateway-Account") or "")
                req_mark_up(sid)
                if is_stepcode and resp.status in (401, 403, 429):
                    step_note_upstream_error(resp.status, resp.getheader("Retry-After") or "")
            except Exception as e:
                if attempts == 1:
                    if via_proxy and AUTOSWITCH:
                        node = switch_node(exclude=(switched,) if switched else ())
                        if node:
                            switched = node
                            log(f"[{method} {self.path}] [sid {sid}] {stage}失败({e})，已换节点 {node} 重试")
                            try:
                                conn.close()
                            except Exception:
                                pass
                            continue
                    elif not via_proxy:
                        if (is_step or is_go_gw or is_go_stepcode) and request_started:
                            # 请求可能已到上游：超时/断流都不自动重发，避免重复扣额度或触发风控
                            log(f"[{method} {self.path}] [sid {sid}] {stage}失败({e})，请求可能已发出，{route} 不自动重试")
                        else:
                            # 仅建连失败（尚未发出请求）允许重试一次；muse/direct 老行为不变
                            log(f"[{method} {self.path}] [sid {sid}] {stage}失败({e})，{route}重试一次")
                            try:
                                if conn:
                                    conn.close()
                            except Exception:
                                pass
                            time.sleep(1)
                            continue
                if via_proxy:
                    # 兜底：降级直连（TUN 全量时等同没用，仅为不断链）
                    log(f"[{method} {self.path}] proxy {stage}失败({e})，降级直连")
                    try:
                        conn.close()
                    except Exception:
                        pass
                    via_proxy = False
                    route = "direct"
                    try:
                        conn = self._open(route, upstream, ctx)
                        conn.sock.settimeout(FIRST_BYTE_TIMEOUT)
                        conn.request(method, self.path, body=body or None, headers=headers)
                        resp = conn.getresponse()
                        req_set_account(sid, resp.getheader("X-Gateway-Account") or "")
                        req_mark_up(sid)
                        req_stage(sid, "等上游首字节", "direct")
                        log(f"[{method} {self.path}] 上游已连接({time.time() - t0:.2f}s) 直连(降级)")
                    except Exception as e2:
                        msg = (f"muse-proxy 连不上上游（代理不可用，直连 {CFG['upstream']} 也失败）："
                               f"{e2}；检查 Clash 是否运行、节点是否可用")
                        log(f"[{method} {self.path}] {msg}")
                        note_error(self.path, "direct", msg)
                        req_finish(sid, False, msg)
                        self.send_proxy_error(502, msg)
                        return
                else:
                    timeout_s = FIRST_BYTE_TIMEOUT if stage == "等待上游首字节" else CONNECT_TIMEOUT
                    hint = ""
                    if len(body) >= 1024 * 1024:
                        hint = f"；请求体{len(body) / 1024 / 1024:.1f}MB，会话过长，先 /compact 压缩或新开会话再试"
                    elif len(body) >= 300 * 1024:
                        hint = f"；请求体{len(body) // 1024}KB偏大，卡死反复出现就先压缩会话"
                    retry_note = "请求可能已发出，未自动重试" if (is_step or is_go_gw or is_go_stepcode) and request_started else "已自动重试1次仍失败"
                    msg = (f"muse-proxy {stage}失败：{e}"
                           f"（{timeout_s}s 内上游无数据则为上游/节点卡住，{retry_note}{hint}）")
                    log(f"[{method} {self.path}] [sid {sid}] {msg}")
                    note_error(self.path, route, msg)
                    req_finish(sid, False, msg)
                    self.send_proxy_error(504 if stage == "等待上游首字节" else 502, msg)
                    return

            # 403 地区限制 → 换节点重试一次
            if via_proxy and resp.status == 403:
                raw = resp.read(65536)
                if is_region_error(raw) and attempts == 1 and AUTOSWITCH:
                    node = switch_node(exclude=(switched,) if switched else ())
                    if node:
                        switched = node
                        log(f"[{method} {self.path}] 403 RegionError，已换节点 {node} 重试")
                        try:
                            conn.close()
                        except Exception:
                            pass
                        continue
                msg = explain_upstream(403, raw)
                log(f"[{method} {self.path}] {msg}（{time.time() - t0:.2f}s）")
                note_error(self.path, "proxy", msg)
                try:
                    conn.close()
                except Exception:
                    pass
                req_finish(sid, False, msg)
                self.send_proxy_error(403, msg)
                return
            break

        log(f"[{method} {self.path}] [sid {sid}] 响应头 {resp.status} ({time.time() - t0:.2f}s) "
            f"{route}")

        # step 非 2xx 明确返回原因，避免 OpenChamber 只看到原始错误体或一直等待。
        if is_step and resp.status >= 400:
            try:
                raw = resp.read(65536)
            except Exception:
                raw = b""
            # stepcode 有专属错误码解释；official / 网关路线走通用解释。
            msg = explain_step_upstream(resp.status, raw) if is_stepcode else explain_upstream(resp.status, raw)
            _auth_gw = gw if is_stepgw else (go_gw if is_go_gw else None)
            if _auth_gw is not None and resp.status == 401:
                msg += f"（{route} 网关鉴权失败：检查网关侧登录态/API Key，网关地址 {_auth_gw['url']}）"
            log(f"[{method} {self.path}] [sid {sid}] {msg}")
            note_error(self.path, route, msg)
            try:
                conn.close()
            except Exception:
                pass
            req_finish(sid, False, msg)
            self.send_proxy_error(resp.status, msg)
            return

        # 3) 其他上游错误也翻成人话
        if via_proxy and resp.status >= 400:
            try:
                raw = resp.read(65536)
            except Exception:
                raw = b""
            msg = explain_upstream(resp.status, raw)
            log(f"[{method} {self.path}] {msg}（{time.time() - t0:.2f}s）")
            note_error(self.path, "proxy", msg)
            try:
                conn.close()
            except Exception:
                pass
            req_finish(sid, False, msg)
            self.send_proxy_error(resp.status, msg)
            return

        # 翻译链路：回包译回客户端要的形状（翻译在前面已定好，不走通用透传）。
        if trans is not None:
            forward_translated(self, conn, resp, trans, trans_req_model, trans_stream, sid, t0, trans_req_messages)
            try:
                conn.close()
            except Exception:
                pass
            return

        self.send_response(resp.status)
        for k, v in resp.getheaders():
            if k.lower() in ("transfer-encoding", "connection", "content-length", "keep-alive"):
                continue
            self.send_header(k, v)
        # 一律 chunked，保证 SSE 边收边发
        self.send_header("Transfer-Encoding", "chunked")
        self.end_headers()
        self.wfile.flush()
        req_mark_e2e(sid)  # 首字节已发出：端到端首字节
        req_stage(sid, "流式传输")

        sent = 0
        err = None
        _prev_tail = b""
        try:
            # HTTP/1.0 上游（回包即关连接）getresponse 后 conn.sock 已为 None，
            # 数据走 resp.fp 照常可读，这里只给还活着的 sock 设空闲超时。
            if conn.sock is not None:
                conn.sock.settimeout(STREAM_IDLE_TIMEOUT)
            while True:
                chunk = resp.read(4096)
                if not chunk:
                    break
                # usage 帧可能跨 read 边界：只在完整行上解析，尾部留给下一次
                tail = _prev_tail + chunk
                cut = tail.rfind(b"\n")
                if cut >= 0:
                    _u_seen = _chunk_usage(tail[:cut])
                    if _u_seen:
                        req_set_usage(sid, _u_seen)
                    _prev_tail = tail[cut + 1:]
                else:
                    _prev_tail = tail
                self.wfile.write(b"%x\r\n%s\r\n" % (len(chunk), chunk))
                self.wfile.flush()
                sent += len(chunk)
                req_progress(sid, len(chunk))
            self.wfile.write(b"0\r\n\r\n")
            self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError) as e:
            err = f"客户端断开({e.__class__.__name__})"
        except Exception as e:
            # 流中途断：绝不能默默补正常结束，否则客户端会一直等。
            err = f"流中断({e.__class__.__name__}: {e})"
            if is_step and "text/event-stream" in (resp.getheader("Content-Type") or "").lower():
                payload = json.dumps({
                    "error": {
                        "type": "muse_proxy_stream_error",
                        "message": f"step 上游流中断：{e}",
                    }
                }, ensure_ascii=False).encode()
                try:
                    self.wfile.write(b"%x\r\n%s\r\n0\r\n\r\n" % (len(payload), payload))
                    self.wfile.flush()
                except Exception:
                    pass
            self.close_connection = True
            try:
                self.connection.shutdown(socket.SHUT_RDWR)
            except Exception:
                pass
        finally:
            dur = time.time() - t0
            traffic_add(0, sent, via_proxy)  # 下行：实际发给客户端的字节
            if err is None:
                req_finish(sid, True, sent=sent)
            elif err.startswith("流中断"):
                req_finish(sid, False, err, sent=sent)
            else:
                # 客户端提前断开：上游本身正常，记 warn 不计入失败
                req_finish(sid, True, err, sent=sent, outcome="warn")
            if err:
                msg = f"muse-proxy {err}，已发 {sent}B 后断开（本轮回复不完整）"
                log(f"[{method} {self.path}] [sid {sid}] {msg} 用时 {dur:.2f}s")
                note_error(self.path, route, msg)
            else:
                log(f"[{method} {self.path}] [sid {sid}] 完成 {sent}B 用时 {dur:.2f}s")
            try:
                conn.close()
            except Exception:
                pass


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True
    request_queue_size = 64  # 默认 5，线程被卡住时新请求会排队表现为「完全无反应」

    # 客户端（OpenCode）断开 keep-alive 连接是常态，别刷一堆 traceback
    def handle_error(self, request, client_address):
        exc = sys.exc_info()[1]
        if isinstance(exc, (ConnectionResetError, BrokenPipeError, ConnectionAbortedError)):
            return
        super().handle_error(request, client_address)


def main() -> None:
    ap = argparse.ArgumentParser(description="OpenCode 本地分流代理：muse 走代理，其他直连")
    ap.add_argument("--port", type=int, default=int(os.environ.get("MUSE_PROXY_PORT", DEFAULT_PORT)))
    ap.add_argument("--upstream", default=os.environ.get("MUSE_PROXY_UPSTREAM", DEFAULT_UPSTREAM))
    ap.add_argument("--proxy", default=os.environ.get("MUSE_PROXY_HTTP", DEFAULT_PROXY))
    args = ap.parse_args()

    CFG.update(port=args.port, upstream=args.upstream, proxy=args.proxy)
    # 先把上次的历史读回来：面板重启后不该从零开始
    load_state()
    # SIGTERM（systemctl restart 的常态）不走 finally，得靠 atexit 兜住最后一次落盘
    atexit.register(lambda: (save_recent(force=True), save_usage()))
    srv = Server(("127.0.0.1", CFG["port"]), Handler)
    _px = f"{'/'.join(PROXY_PREFIXES)}* 经 {CFG['proxy']}" if CFG["proxy"] else f"{'/'.join(PROXY_PREFIXES)}* 直连（未配置 MUSE_PROXY_HTTP）"
    log(f"muse-proxy 监听 127.0.0.1:{CFG['port']} → {CFG['upstream']}（{_px}，其他直连；go-step5 走 {GO_STEP5_ROUTE}，go-qwen38 走 qwenwork/deepseek-flash）")
    log(f"超时 建连{CONNECT_TIMEOUT}s 请求体{BODY_READ_TIMEOUT}s 首字节{FIRST_BYTE_TIMEOUT}s 流空闲{STREAM_IDLE_TIMEOUT}s")
    if PREFLIGHT:
        t = threading.Thread(target=prober_loop, name="prober", daemon=True)
        t.start()
        log(f"后台探活线程已启动（每{PROBE_INTERVAL}s，握手{PREFLIGHT_TIMEOUT}s），主流程不等待探活")
    log(f"换节点 {'开' if AUTOSWITCH else '关'}(控制口 {CTL})")
    log(f"step 流控 并发{STEP_MAX_CONCURRENCY} 最小间隔{STEP_MIN_INTERVAL:g}s 排队{STEP_QUEUE_TIMEOUT:g}s 错误冷却{STEP_ERROR_COOLDOWN}s")
    log(f"历史落盘 {STATE_DIR}（最近请求 {RECENT_MAX} 条）")

    # 兜底落盘：正常路径每条请求结束都会写（按 3 秒合并），这里防的是
    # 高并发下最后几条还没到合并窗口就被 SIGKILL 的情况。
    def _flusher():
        while True:
            time.sleep(RECENT_SAVE_MIN_MS / 1000.0)
            try:
                save_recent()
            except Exception:
                pass
    threading.Thread(target=_flusher, name="state-flusher", daemon=True).start()

    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        # 退出前把没落盘的补上（SIGTERM 走 atexit，KeyboardInterrupt 走这里）
        try:
            save_recent(force=True)
            save_usage()
        except Exception:
            pass
        srv.server_close()


if __name__ == "__main__":
    main()
