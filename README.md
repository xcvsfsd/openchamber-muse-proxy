# openchamber-muse-proxy

本地分流反向代理。按请求体里的 `model` 决定上游，把 OpenAI Chat 协议翻译给只懂 chat 的上游，
其余原样透传。纯标准库 Python，只监听 `127.0.0.1:8788`。

## 分流规则

| 命中 | 去哪 |
|---|---|
| `muse*` / `beam*` | 经 `MUSE_PROXY_HTTP` 指定的 HTTP 代理访问 `opencode.ai` |
| `qwen3.8-flash`（含 `opencode-go/` 前缀） | 转本地网关的 `deepseek-flash` |
| `qwen3.8-flash`（go 线） | 转 deepseek 走哪家积分：按 `MUSE_PROXY_GO_FLASH_ROUTE`（`qwenwork` / `workbuddy`），面板可热切换。QW 映射 `deepseek-flash`，WB 映射 `deepseek-v4.1-flash[1M]` |
| `step-5`（go 线） | 按 `MUSE_PROXY_GO_STEP5_ROUTE`：`qwenwork` / `workbuddy` / `stepcode` / `direct`（固定值，不提供热切换） |
| `/stepfun/v1` 前门 | 按 `MUSE_PROXY_STEP5_ROUTE`，`stepcode` 路线会仿 Step Code 指纹发包 |
| 其他 | 直连 `opencode.ai` |

前缀可用 `MUSE_PROXY_MODEL_PREFIXES` 覆盖（逗号分隔）。

## 协议翻译

客户端按模型能力选协议，而上游多数只懂 OpenAI `/chat/completions`：

- `/messages`（Anthropic）→ chat，回包再译回 Anthropic SSE
- `/responses`（OpenAI Responses）→ chat，回包译回 Responses SSE
- `previous_response_id` 靠进程内存里的 transcript 续接（只存消息，不存密钥）

译不动就返回 400 并说明原因，绝不悄悄走原生扣费。

**已知边界**：`max_tokens` 小于思考所需时，正文可能是空的（预算被 reasoning 吃光），
此时思考内容仍会通过 thinking 块返回，不是卡死。

## 运维

- 本机由 qw-gateway 托管为子进程（`muse-proxy.service` 已 disable，单元留着回退）；
  网关有 15s 看门狗，网关停了子进程随 cgroup 一起收
- 健康检查：`curl http://127.0.0.1:8788/__health`
- 换节点：`POST /__switch {"node":"..."}`；测速换最快：`POST /__clash-refresh`
- 流量（收发字节）只在内存，重启清零；**最近请求与当日缓存命中落盘**（`~/.local/state/muse-proxy/`，
  `recent.json` / `usage.json`），重启后继续累计，网关重启面板不会再从零开始。
  `MUSE_PROXY_STATE_DIR` 换目录，`MUSE_PROXY_RECENT_MAX` 改保留条数（默认 200）。
  写盘按 3 秒合并；退出时（含 SIGTERM）兜底再写一次。
- 面板在 `http://127.0.0.1:3001/`（qw-gateway 的反代面板），本扩展 `contributes: {}` 不再注册 UI

## 安装

```bash
./scripts/install.sh --proxy <代理主机>:7897 [--ctl <控制口主机>:9097]
```

做四件事：拷脚本到 `~/.local/bin`（自动备份旧的）、写 `~/.config/muse-proxy/env`、
注册 systemd user 服务、健康检查。没有 systemd 的机器只拷脚本。

源码唯一真相是 `vendor/muse-proxy.py`。代理地址与控制口地址都不写进源码，
只能由参数或环境变量（`MUSE_PROXY_HTTP` / `MUSE_PROXY_CTL`）提供；
留空表示不启用（`muse*` 会退回直连，换节点接口返回未配置）。

`opencode.json` 默认不碰，装完手工合：

```json
{ "provider": { "opencode-go": { "options": { "baseURL": "http://127.0.0.1:8788/zen/go/v1" } } } }
```

## 主要环境变量

| 变量 | 默认 | 说明 |
|---|---|---|
| `MUSE_PROXY_PORT` | `8788` | 监听端口（仅 127.0.0.1） |
| `MUSE_PROXY_HTTP` | 空 | 走代理的出口，`host:port` |
| `MUSE_PROXY_CTL` | 空 | mihomo/Clash 控制口，换节点与测速用 |
| `MUSE_PROXY_MODEL_PREFIXES` | `muse,beam` | 走代理的模型前缀 |
| `MUSE_PROXY_GO_STEP5_ROUTE` | `qwenwork` | go 线 `step-5` 的四档路线（固定，不走面板切换） |
| `MUSE_PROXY_GO_FLASH_ROUTE` | `qwenwork` | go 线 `qwen3.8-flash` 转 deepseek 走哪家积分，面板「积分后端」可热切换 |
| `MUSE_PROXY_WB_FLASH_MODEL` | `deepseek-v4.1-flash[1M]` | 走 WorkBuddy 时 qwen3.8-flash 映射的上游模型名 |
| `MUSE_PROXY_QW_GATEWAY` | `http://127.0.0.1:8790` | 本地 OpenAI 兼容网关地址 |
| `MUSE_PROXY_GW_MIN_INTERVAL` | `0.5` | 网关路线出发错峰（秒），0 关闭；不限制并发 |
| `MUSE_PROXY_PREFLIGHT` | 开 | 后台节点探活，主流程不等待 |
| `MUSE_PROXY_STATE_DIR` | `~/.local/state/muse-proxy` | 最近请求与当日用量落盘目录 |
| `MUSE_PROXY_RECENT_MAX` | `200` | 最近请求保留条数 |

## License

MIT