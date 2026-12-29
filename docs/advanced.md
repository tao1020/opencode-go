# 高级配置与离线安装

本文件对应 **0.13.3**（合入上游 0.7.6 重写之后的架构）。

## 手动安装与离线升级（tgz）

仓库根目录随每次发版追踪唯一一个预打包归档 `dsh-opencode-go-0.13.3.tgz`，内含 `lib/` 编译产物、清单、`cordis.patch.yml`、文档与打包许可文件；无需本机 `git` 或构建步骤。

1. 从仓库根目录打开 [`dsh-opencode-go-0.13.3.tgz`](../dsh-opencode-go-0.13.3.tgz)，点击 **Download raw file**。
2. 保存到不含空格与特殊字符的本地目录。
3. 在 DSH / DS Bot 的 **插件 → 添加插件** 中选择该 `.tgz` 的完整路径；安装后点击 **立即启用**。
4. 升级旧版时，先在插件列表移除旧版，再按上面步骤安装本地 `.tgz`（已保存的账号、Key 与设置会保留）。
5. 重启客户端后打开 **设置 → OpenCode Go → 关于**，确认版本为 `0.13.3`。

命令行等价方式（Node.js 24.22.3+ 或 26.13.1+；DSH 0.3.0-rc.1 起）：

```sh
dsh plugin --profile web add /path/to/dsh-opencode-go-0.13.3.tgz
dsh plugin --profile headless add /path/to/dsh-opencode-go-0.13.3.tgz
```

## 运行环境

- **DSH 0.3.x / 0.4.x**：`engines.dsh` 为 `^0.3.0-rc.1 || ^0.4.0-alpha.1 || 0.4.1-alpha.1`。与旧 0.12.0（DSH 0.2.3-alpha.3 基线）相比需要较新的 DSH 宿主；升级后迁移逻辑会清理已弃用的旧配置字段。
- **Node.js**：`^24.22.3 || >=26.13.1`。

## 0.13.3 基线与移除的上游 stock 功能

0.13.3 合入上游 0.7.6 的完整重写（新 `src/host` / `src/shared` / `src/client` 分层、宿主侧账号池与会话亲和、新请求执行器）。以下 0.6.2 时代的上游 stock 功能随重写被移除，本版不再提供，旧配置字段在迁移时清除：

- Free 通道（`dsh-opencode-free`、`freeEnabled` / `freeBaseURL`、Bun HTTP worker、SOCKS5 隧道）
- 子智能体分配池（`autoAssignSubagents`、`excludeDefaultFromSubagentPool`、账号参与开关）
- `autoSwitch` 开关；新上游在产生输出前始终按账号列表/健康度自动换号
- `goPlan` 与模型详情「满额预估请求数」UI
- 原生常驻额度条对齐等旧界面能力

## 本 fork 保留并移植的定制

- **本地隐私保护（默认关闭）**：`privacyEnabled: true` 后，仅 Go 的 `deepseek-v4.1-flash` 且协议为 `chat-completions` 的请求会经本地 `privacy-guard` daemon 出站脱敏；保护路径强制 HTTP，并在返回文本/工具参数中还原。其他模型与协议不保护。配置见 [`docs/privacy.md`](privacy.md)，本地服务见 [`privacy-guard/README.md`](../privacy-guard/README.md)。
- **按额度燃烧速率的多账号轮询**：`balanceAccounts: true`（默认 `false`，可在 **设置 → OpenCode Go → 账号池 → 多账号轮询** 打开）。同一会话绑定一个账号，新会话按 5 小时 / 每周 / 每月三个窗口的 `剩余额度 ÷ 距重置时间` 最大速率选择账号，速率领先仅 1.15× 以上才改顺序；任一窗口剩余不足 5% 的账号排后；超过 15 分钟的读数不用于排序，路由不等待额度读取。
- **区域限制**：网关返回「model is hosted outside Europe and the United States…」时识别为 `REGION_RESTRICTED`，视为账号不可用并换号；`QUOTA` 与 `REGION_RESTRICTED` 冷却 1 小时，率限（`RATE_LIMIT`）按 `Retry-After` 或默认 15 秒，凭据错误 5 分钟。手动选号或更换 Key 会清除该账号冷却且不使在途凭据版本失效。
- **官方风格显示**：`deepseek-v4.1-flash` / `deepseek-v4.1-flash-fast` 显示为 `DeepSeek-V4.1-Flash` / `DeepSeek-V4.1-Flash-Fast`，并带中性 `1214` 徽标。

## 主要配置字段

| 字段 | 说明 |
| --- | --- |
| `enabled` | Go 提供方总开关 |
| `transport` | `websocket`（优先）或 `http`；隐私保护启用时受保护请求强制 `http` |
| `accounts` / `apiKeyEnv` | 最多 20 个账号及当前账号引用 |
| `balanceAccounts` | 多账号轮询（新会话按额度燃烧速率选号），默认 `false` |
| `baseURL` / `proxyURL` | Go 网关与可选 HTTP(S)/SOCKS5 代理 |
| `refreshMinutes` / `streamIdleTimeoutMs` / `requestPreparationTimeoutMs` / `requestTimeoutMs` | 模型目录缓存与请求/流超时 |
| `retryPolicy` | 宿主重试策略；默认含 `INVALID_TOOL_ARGUMENTS` 等可重试错误码 |
| `autoEnableNewModels` / `knownModelIds` / `deferredModelIds` / `modelVisibility` | 模型自动启用与手动可见性 |
| `sidebarEntry` / `usageDisplay` / `showSidebarQuota` / `showComposerQuota` / `showComposerUsage` / `sidebarQuotaStyle` / `showModelMultiplier` / `usagePillStyle` / `usagePanelStyle` / `usagePillBorder` / `usagePillMonthlyBorder` / `appearanceTheme` | 界面与额度展示 |
| `privacyEnabled` / `privacyEndpoint` / `privacyKeyFile` / `privacyTimeoutMs` | 本地隐私保护（默认关闭；`privacyKeyFile` 为空时使用 `~/.local/state/privacy-guard/client-key`） |

更完整的账号池同步模型见 [`docs/state-sync.md`](state-sync.md)，上下文预算与回放见 [`docs/context-budget.zh.md`](context-budget.zh.md)。
