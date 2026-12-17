# openchamber-muse-proxy

> **已废弃（原独立 muse-proxy）**：Python 版 `muse-proxy`（原 8788 反代）与旧 3001 网关已废弃，
> 全部合并进单进程 [`qwen-gateway`](https://github.com/xcvsfsd/qwen-gateway)（`127.0.0.1:8788`）。
> 本仓库仅保留 OpenChamber 插件（状态区 + 管理面板 + 薄 service），不再包含反代实现。

OpenChamber 插件（UI），给合并后的 `qw-gateway`（单进程，`127.0.0.1:8788`）提供两块界面：

- **状态区**（`contributes.statusSection`）：节点名 + 换线/重启/刷新额度/管理按钮；千问账号列表
  （切主力/刷新/删除二次确认，每行显示自己的上次刷新时间）；底部「切换到 opencode」按钮
  （当前线路为 opencode 时禁用并显示使用中）。标题栏 `↻` 刷新全部账号余额；不展示 Go 额度。
- **管理面板**（`contributes.panel`）：代理出口/控制口、千问 OAuth 授权登录。

模型分流、上游透传、千问账号池、Clash 换线等逻辑都在 `qw-gateway` 仓库，本仓库只保留面板与
一个薄的本机 service（经回环转发到 8788）。

## 开发

```bash
bun install
bun run build      # 生成 status/main.js、panel/main.js、status/index.html、panel/index.html
bun run typecheck
```

OpenChamber 安装扩展不构建，`status/`、`panel/`、`service/main.js` 必须提交。

## service 边界

`service/main.js` 启动时读 `~/.config/qw-gateway/env` 的 `PORT`（现 8788，缺省也回落 8788），只向回环转发白名单接口：
`account/refresh|primary|delete`、`backend/switch`、`proxy/action`、`quota/refresh-all`、`secrets/set`、
`login/start|poll`，以及状态区/管理面板需要的 `/overview` 聚合。

## License

MIT
