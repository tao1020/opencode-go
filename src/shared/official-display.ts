/** Official-style display names and badge for OpenCode Go DeepSeek models in pickers. */
export type OfficialDisplayTone = 'neutral' | 'info' | 'success' | 'warning'

export interface OfficialModelDisplay {
  readonly name: string
  readonly badge?: { readonly text: string; readonly tone: OfficialDisplayTone }
}

const OFFICIAL_DISPLAY: Readonly<Record<string, OfficialModelDisplay>> = {
  'deepseek-v4.1-flash': { name: 'DeepSeek-V4.1-Flash', badge: { text: '1214', tone: 'neutral' } },
  'deepseek-v4.1-flash-fast': { name: 'DeepSeek-V4.1-Flash-Fast', badge: { text: '1214', tone: 'neutral' } },
}

export function officialDisplayOf(id: string): OfficialModelDisplay | undefined {
  return Object.hasOwn(OFFICIAL_DISPLAY, id) ? OFFICIAL_DISPLAY[id] : undefined
}
