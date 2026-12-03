/**
 * Vitest alias target for `@deepseek-ai/dsh-client-ui-slots/client`: evaluate the
 * published browser bundle so slot registrations behave exactly as in the Web app.
 */
import { loadBundle } from './browser-module.ts'

const slots = loadBundle('@deepseek-ai/dsh-client-ui-slots')

export const SlotCore = slots.SlotCore as typeof import('@deepseek-ai/dsh-client-ui-slots/client').SlotCore
