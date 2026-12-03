/**
 * Vitest alias target for `@deepseek-ai/dsh-client-ui-primitives/client`: the
 * published entry is a browser module-loader bundle, so load it with
 * `loadBundle` and re-export the components the Web client mounts.
 */
import { loadBundle } from './browser-module.ts'

const primitives = loadBundle('@deepseek-ai/dsh-client-ui-primitives')

export const Button = primitives.Button as typeof import('@deepseek-ai/dsh-client-ui-primitives/client').Button
export const Switch = primitives.Switch as typeof import('@deepseek-ai/dsh-client-ui-primitives/client').Switch
export const Tag = primitives.Tag as typeof import('@deepseek-ai/dsh-client-ui-primitives/client').Tag
export const Tooltip = primitives.Tooltip as typeof import('@deepseek-ai/dsh-client-ui-primitives/client').Tooltip
export const Modal = primitives.Modal as typeof import('@deepseek-ai/dsh-client-ui-primitives/client').Modal
export const IconQuestionOutlineRegular =
  primitives.IconQuestionOutlineRegular as typeof import('@deepseek-ai/dsh-client-ui-primitives/client').IconQuestionOutlineRegular
export const IconChevronDownOutlineRegular =
  primitives.IconChevronDownOutlineRegular as typeof import('@deepseek-ai/dsh-client-ui-primitives/client').IconChevronDownOutlineRegular
