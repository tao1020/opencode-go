# Independent package notes

- **Package**: `dsh-opencode-go` (0.13.3) is a single Cordis plugin bundle for DeepSeek Harness (DSH).
- **Host baseline**: DSH `^0.3.0-rc.1 || ^0.4.0-alpha.1 || 0.4.1-alpha.1` with Node.js `^24.22.3 || >=26.13.1`, matching upstream 0.7.6's rewritten `src/host` / `src/shared` / `src/client` architecture.
- **Route identity**: the bundle registers configuration entry `id: opencode-go` (`cordis.patch.yml`) and the paid Go provider id `dsh-opencode-go` (`DSH OpenCode Go`). The former `dsh-opencode-free` route was removed with upstream 0.7.6's rewrite.
- **Fork additions**: local privacy guard (`privacyEnabled`, `src/host/privacy.ts`, `privacy-guard/`), burn-rate account rotation (`balanceAccounts`, `src/shared/quota-plan.ts`), `REGION_RESTRICTED` handling and cooldowns, manual-pick cooldown clearing, and official-style DeepSeek-V4.1-Flash names/badge.
- **Packaging**: `npm run pack:release` builds `lib/` and writes `dsh-opencode-go-0.13.3.tgz` at the repository root; `scripts/check-pack.mjs` verifies the tracked archive matches the workspace.
