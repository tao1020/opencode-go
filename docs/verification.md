# Verification

Run on Node.js 24.22.3+ with the repository dependencies installed (`npm ci`).

| Check | Command | Scope |
| --- | --- | --- |
| Typecheck | `npm run typecheck` | Host and client TypeScript (DSH 0.3.x types) |
| Source hygiene | `npm run check:hygiene` | UTF-8, LF, final newline, trailing whitespace |
| Build/type checks + full suite | `npm run test:ci` | `npm run compile`, public API type check, full Vitest suite |
| Full verification | `npm run verify` | compile, typecheck, hygiene, full tests, built-artifact type checks, installed-package smoke, package check |
| Release tarball | `npm run pack:release` | Rebuilds `lib/` and produces the single tracked root `dsh-opencode-go-0.13.2.tgz` |
| Privacy Go service | `cd privacy-guard && gofmt -l . && go vet ./... && go test -race ./...` | Local privacy-guard daemon |
| Opt-in real daemon integration | `PRIVACY_GUARD_TEST_BINARY=/tmp/privacy-guard-test npx vitest run tests/host/privacy-daemon.integration.spec.ts` | Masking/restoration against the compiled Go daemon (skipped without the binary) |

Verified on 0.13.2: `npm test` reports **1833 passed / 1 skipped** (56 files: 55 passed / 1 skipped; the skipped suite is the opt-in compiled-daemon privacy integration test).

Coverage highlights for 0.13.2:

- Upstream 0.7.6 host/client suites: account pool, session affinity, failover, WebSocket stability, catalog/pricing, DSH Go console/usage, analytics, appearance/settings UI.
- Fork-specific suites: `tests/host/privacy*.spec.ts` (masking gate, token restoration, tool arguments, credential file, transport limits), `tests/shared/quota-plan.spec.ts` (burn-rate ordering and ledger), `tests/host/balance-rotation.spec.ts` (manager ordering, cooled-account exclusion, cooldown clearing), `tests/shared/official-display.spec.ts` and host adapter/catalog assertions, region classification and cooldown tests in `tests/host/accounts.spec.ts` / client fallback copy tests.
- Removed stock features (Free route, subagent pool, autoSwitch/goPlan UI) are no longer covered because they were removed with upstream 0.7.6's rewrite.
