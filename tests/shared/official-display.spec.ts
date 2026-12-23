import { describe, expect, it } from 'vitest'
import { officialDisplayOf } from '../../src/shared/official-display.ts'
import { parseGoModelCatalog } from '../../src/shared/models.ts'

describe('official model display', () => {
  it('maps the two Flash ids to official names and a neutral badge', () => {
    expect(officialDisplayOf('deepseek-v4.1-flash')).toEqual({
      name: 'DeepSeek-V4.1-Flash', badge: { text: '1214', tone: 'neutral' },
    })
    expect(officialDisplayOf('deepseek-v4.1-flash-fast')).toEqual({
      name: 'DeepSeek-V4.1-Flash-Fast', badge: { text: '1214', tone: 'neutral' },
    })
    expect(officialDisplayOf('deepseek-v4-pro')).toBeUndefined()
  })

  it('overrides the catalog RPC name while keeping unrelated models unchanged', () => {
    const catalog = parseGoModelCatalog({
      stale: false,
      models: [
        { id: 'deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash' },
        { id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro' },
      ],
    })
    expect(catalog.models.map(model => model.name)).toEqual(['DeepSeek-V4.1-Flash', 'DeepSeek V4 Pro'])
  })
})
