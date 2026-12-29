# Advanced configuration and offline installation

This document covers **0.13.3** (after merging upstream's 0.7.6 rewrite).

## Manual installation and offline updates (tgz)

Each repository release tracks one prebuilt archive at the root: `dsh-opencode-go-0.13.3.tgz`, containing the compiled `lib/`, manifest, `cordis.patch.yml`, docs and license files. No local `git` or build step is required.

1. Open [`dsh-opencode-go-0.13.3.tgz`](../dsh-opencode-go-0.13.3.tgz) at the repository root and click **Download raw file**.
2. Save it to a path without spaces or special characters.
3. In DSH / DS Bot open **Plugins → Add plugin** and select the full local `.tgz` path, then click **Enable now**.
4. To upgrade, remove the older plugin first, then install the local `.tgz` the same way (saved accounts, keys and settings are kept).
5. Restart the client and confirm version `0.13.3` under **Settings → OpenCode Go → About**.

Command-line equivalent (Node.js 24.22.3+ or 26.13.1+; DSH 0.3.0-rc.1+):

```sh
dsh plugin --profile web add /path/to/dsh-opencode-go-0.13.3.tgz
dsh plugin --profile headless add /path/to/dsh-opencode-go-0.13.3.tgz
```

## Runtime requirements

- **DSH 0.3.x / 0.4.x**: `engines.dsh` is `^0.3.0-rc.1 || ^0.4.0-alpha.1 || 0.4.1-alpha.1`. Compared with 0.12.0 (DSH 0.2.3-alpha.3 baseline) this requires a newer DSH host; migrations clean up retired old settings after upgrade.
- **Node.js**: `^24.22.3 || >=26.13.1`.

## 0.13.3 baseline and removed upstream-stock features

0.13.3 merges upstream 0.7.6's full rewrite (new `src/host` / `src/shared` / `src/client` layers, host-side account pool and session affinity, and a new request executor). These former 0.6.2 upstream-stock features were removed by that rewrite and are no longer available; old fields are retired by migrations:

- Free route (`dsh-opencode-free`, `freeEnabled` / `freeBaseURL`, Bun HTTP worker, SOCKS5 tunnel)
- Subagent assignment pool (`autoAssignSubagents`, `excludeDefaultFromSubagentPool`, per-account participation)
- `autoSwitch` toggle; the new upstream always fails over across accounts before producing output
- `goPlan` and the per-model "full-quota request estimate" UI
- Native resident-strip parity and other legacy UI capabilities

## Fork additions preserved and ported

- **Local privacy guard (off by default)**: with `privacyEnabled: true`, only Go `deepseek-v4.1-flash` requests using the `chat-completions` protocol are masked outbound by the local `privacy-guard` daemon; protected requests are forced over HTTP and streamed text/tool arguments are restored locally. Other models and protocols are unprotected. See [`docs/privacy.md`](privacy.md) and [`privacy-guard/README.md`](../privacy-guard/README.md).
- **Burn-rate account rotation**: `balanceAccounts: true` (default `false`; toggle under **Settings → OpenCode Go → Accounts → Spread requests across accounts**). A conversation stays bound to one account; a new conversation starts on the account with the highest remaining-allowance ÷ time-to-reset ratio across the rolling, weekly and monthly windows. The rotation only changes when the leading account burns at least 1.15× faster; an account below 5% in any window goes last. Readings older than 15 minutes are not used, and routing never waits for quota reads.
- **Region restriction and cooldowns**: the gateway message "model is hosted outside Europe and the United States…" is classified as `REGION_RESTRICTED`, treated as an account-level failure and retried on another account. `QUOTA` and `REGION_RESTRICTED` cool down for one hour; `RATE_LIMIT` honors `Retry-After` (default 15 s); credential failures cool down for five minutes. Manually picking an account or replacing its key clears that account's cooldown without invalidating in-flight credential versions.
- **Official-style display**: `deepseek-v4.1-flash` / `deepseek-v4.1-flash-fast` appear as `DeepSeek-V4.1-Flash` / `DeepSeek-V4.1-Flash-Fast` with the neutral `1214` badge.

## Main configuration fields

| Field | Purpose |
| --- | --- |
| `enabled` | Go provider master switch |
| `transport` | `websocket` (preferred) or `http`; protected privacy requests are forced to `http` |
| `accounts` / `apiKeyEnv` | Up to 20 accounts and the active account reference |
| `balanceAccounts` | Burn-rate multi-account rotation for new conversations, default `false` |
| `baseURL` / `proxyURL` | Go gateway and optional HTTP(S)/SOCKS5 proxy |
| `refreshMinutes` / `streamIdleTimeoutMs` / `requestPreparationTimeoutMs` / `requestTimeoutMs` | Catalog cache and request/stream timeouts |
| `retryPolicy` | Host retry policy; defaults include `INVALID_TOOL_ARGUMENTS` and other retryable codes |
| `autoEnableNewModels` / `knownModelIds` / `deferredModelIds` / `modelVisibility` | Automatic model enablement and manual visibility |
| `sidebarEntry` / `usageDisplay` / `showSidebarQuota` / `showComposerQuota` / `showComposerUsage` / `sidebarQuotaStyle` / `showModelMultiplier` / `usagePillStyle` / `usagePanelStyle` / `usagePillBorder` / `usagePillMonthlyBorder` / `appearanceTheme` | UI and quota presentation |
| `privacyEnabled` / `privacyEndpoint` / `privacyKeyFile` / `privacyTimeoutMs` | Local privacy guard (off by default; empty `privacyKeyFile` uses `~/.local/state/privacy-guard/client-key`) |

See [`docs/state-sync.md`](state-sync.md) for account-pool/session sync details and [`docs/context-budget.en.md`](context-budget.en.md) for context budget and replay behavior.
