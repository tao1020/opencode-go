<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/logo-dark.png">
    <img src="assets/readme/logo-light.png" alt="DSH-OCGO" width="480">
  </picture>
</p>

<h1 align="center">dsh-opencode-go</h1>

<p align="center">
  <a href="README.md">简体中文</a> · <a href="#installation">Installation</a> · <a href="#features">Features</a> · <a href="#whats-improved">What’s improved</a>
</p>

Use **OpenCode Go** models in [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness). Check your quota and switch accounts while chatting, or review usage and spending by model.

## Installation

You'll need **DSH 0.3.x / 0.4.0-alpha.1 / 0.4.0-rc.1 / 0.4.1-alpha.1** (starting with 0.3.0-rc.1) and an **OpenCode Go API key**.

1. Download [dsh-opencode-go-0.13.3.tgz](dsh-opencode-go-0.13.3.tgz). Leave it compressed.
2. In DSH Desktop, DSH Web or DS Bot, open **Plugins → Add plugin** and enter the full local path to the package. Select **Install → Enable now**, then fully restart the app or `dsh web`.
3. Go to **Settings → OpenCode Go → General**, select **Add account**, and enter an account name and your API key.
4. In a conversation, select a model under **DSH OpenCode Go**. The quota indicator should appear beside the composer.

**Upgrading?** Remove the old version from the plugin list before installing the new package. Your saved accounts and settings carry over. Check the account pool after upgrading and disable any accounts you want to keep out of everyday chats.

<details>
<summary>Watch the installation walkthrough</summary>

![Installing the local package in DSH](assets/readme/install-via-dsh.gif)

</details>

<details>
<summary>Install on mobile with DSH Go</summary>

Open **Plugins → Add plugin → Local path**, select the downloaded package, install and enable it, then restart the engine when prompted. Tap the quota bar above the composer to manage accounts and models.

The native panels require a recent DSH Go app and a local engine. For SSH or relay hosts, use the web interface. The native mobile panel shows your API key as you type, so enter it in private.

</details>

<details>
<summary>Install from the command line for Web or Headless</summary>

For DSH installed via npm, use Node.js 24.22.3 or later in the 24.x series, or 26.13.1 or later. DSH Desktop includes its own runtime.

From the download directory, run the command for your profile.

```sh
dsh plugin --profile web add ./dsh-opencode-go-0.13.3.tgz
dsh plugin --profile headless add ./dsh-opencode-go-0.13.3.tgz
```

For Headless, follow the [account and default model example](examples/headless.patch.yml). If your old profile only sets `apiKeyEnv`, add an `accounts` entry as shown.

</details>

<details>
<summary>Control whether new models are enabled automatically</summary>

**Settings → OpenCode Go → Models → Automatically enable new models** is on by default. Turn it off to review future additions before enabling them. Before each change, the plugin refreshes the catalog and preserves the settings of all models currently listed, including those hidden by a search or filter. If the refresh fails, the switch stays in its previous position.

Suppose model B appears while automatic enablement is off. If B is still listed when you turn it back on, B stays disabled. If B has been removed by then, it counts as a new model when it returns. Any manual choice you made for B still applies.

The plugin records existing model IDs separately. Only manual choices go into `modelVisibility`. If the provider later deprecates a model, it disappears from the picker unless you explicitly enabled it.

**Show only selected models in a new deployment**

For a new profile, turn off automatic enablement in `cordis.patch.yml` and list the models to show. Replace the example ID with the model IDs you want to enable.

```yaml
- id: opencode-go
  config:
    autoEnableNewModels: false
    knownModelIds: []
    modelVisibility:
      deepseek-v4.1-flash: true
```

An empty `knownModelIds` list keeps no models enabled by default. To preserve an existing selection, turn off the switch in the UI instead. These settings control the conversation picker only. They do not block direct requests by model ID.

</details>

## Features

Enable **Sidebar entry** in **Settings → OpenCode Go → Appearance → Sidebar** to open the console from the sidebar.

![DSH Desktop with the sidebar quota card and chat composer](assets/readme/dsh-desktop-overview.png)

- **Check your quota**. Click the indicator beside the composer to see usage and reset times for your 5-hour, weekly and monthly limits.
- **Manage up to 20 accounts**. New chats and subagents share the load. Existing chats keep their account when possible. The plugin can switch accounts automatically when you hit a rate limit, or you can switch manually.
- **Track usage and spending**. In **Usage**, compare requests, tokens, cache hit rate and spending for today or the last 7, 30 or 90 days. Viewing another account’s report leaves your chat on its current account.
- **Choose models**. Compare prices, context windows and output limits. Hide models you rarely use and adjust reasoning effort in chat where supported.
- **Remember reasoning effort**. By default, desktop and web clients remember your last choice per model locally. Switching models or reopening a main chat restores it and updates the DSH selection for new chats. Default restores the provider default. Off is a separate choice. Disable or clear these preferences under Models. Clearing leaves existing chats unchanged. A complete catalog refresh removes delisted models.
- **Customize the display**. Choose from two themes and five quota styles. You can also pop the sidebar quota card out and move it around the window.
- **Opt-in privacy guard** (off by default): masks detected textual secrets only for Go `deepseek-v4.1-flash` Chat Completions requests through the local daemon and restores them in streamed text and tool arguments; other models stay unprotected.
- **Burn-rate account rotation**: enable **Accounts → Spread requests across accounts** (`balanceAccounts`). A conversation stays on one account while a new conversation starts on the account with the highest remaining-allowance-to-reset ratio across the 5-hour, weekly and monthly windows. Region and quota cooldowns last one hour.
- **Official-style model display**: `deepseek-v4.1-flash` / `deepseek-v4.1-flash-fast` appear as `DeepSeek-V4.1-Flash` / `DeepSeek-V4.1-Flash-Fast` with the neutral `1214` badge.

## What's improved

- **Chats with more images**. Large images resize automatically. When a conversation has too many images, the plugin prioritizes recent ones and keeps your original attachments and chat history intact. Resend an older image if the model needs to see it again.
- **Less uploading in long chats**. Supported models can continue with just the new content. If a connection drops and the plugin can't tell whether the last request ran, it stops automatic retries to reduce the risk of duplicate charges.
- **Clearer system instructions**. Headings and instructions added during a conversation now keep their paragraph breaks.

## 0.13.3 baseline and fork additions

- This release merges upstream's 0.7.6 rewrite (upstream `main` / `v0.7.6`, DSH 0.3.x baseline, `engines.dsh ^0.3.0-rc.1 || ^0.4.0-alpha.1 || 0.4.1-alpha.1`). The code now uses the new `src/host`, `src/shared` and `src/client` layers.
- Upstream 0.7.6 removed these former 0.6.2 stock features: the Free route, subagent assignment pool, `autoSwitch` toggle, `goPlan`/per-model quota-estimate UI and native resident-strip parity. They are no longer exposed.
- Fork additions ported onto the rewrite: opt-in local privacy guard (`privacyEnabled`, see [docs/privacy.md](docs/privacy.md) and [`privacy-guard/`](privacy-guard/README.md)), burn-rate multi-account rotation (`balanceAccounts` toggle under Settings → OpenCode Go → Accounts, off by default), `REGION_RESTRICTED` one-hour cooldown and notice, clearing an account's cooldown on manual pick/key replacement, and official-style DeepSeek-V4.1-Flash display names with the neutral `1214` badge.
- Full details are in [CHANGELOG.md](CHANGELOG.md).

## Further reading

- [Privacy guard](docs/privacy.md) and the [local privacy-guard service](privacy-guard/README.md)
- [Context budget and replay usage](docs/context-budget.en.md): how `max_tokens` is estimated and clamped from replayed usage, the post-pruning 400001 failure analysis, and long-session troubleshooting ([简体中文](docs/context-budget.zh.md)).

[Releases](https://github.com/Duskriver/dsh-opencode-go/releases) · [Report an issue](https://github.com/Duskriver/dsh-opencode-go/issues) · [MIT license](LICENSE)
