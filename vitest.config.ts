import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'
import { googleFetchVitePlugin } from './scripts/google-fetch-bridge.mjs'
export default defineConfig({
  plugins: [googleFetchVitePlugin()],
  resolve: {
    alias: [{
      find: /^@deepseek-ai\/dsh-client-ui-primitives\/client$/,
      replacement: resolve('tests/support/primitives.ts'),
    }, {
      find: /^@deepseek-ai\/dsh-client-ui-slots\/client$/,
      replacement: resolve('tests/support/slots.ts'),
    }],
  },
  test: {
    setupFiles: ['tests/setup.ts'],
    include: ['tests/*.spec.ts', 'tests/*.client.spec.tsx'],
    testTimeout: 15000,
    sequence: { hooks: 'stack' },
    server: { deps: { inline: ['@deepseek-ai/dsh-client-ui-primitives', 'opencode-go-pi-ai', '@google/genai'] } },
  },
})
