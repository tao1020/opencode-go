/**
 * Published DSH Web packages are browser module-loader bundles, not ESM Node can
 * import. Evaluate one against the jsdom globals so tests exercise the same
 * module the Web client mounts, resolving sibling chunks the loader embeds in
 * the same file and lazy language assets from disk.
 */
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { runInThisContext } from 'node:vm'
import * as React from 'react'
import * as jsxRuntime from 'react/jsx-runtime'
import * as ReactDOM from 'react-dom'
import * as store from '@deepseek-ai/dsh-client-store'

interface Registration {
  id?: string
  chunk?: string
  factory: (require: (id: string) => unknown) => Record<string, unknown>
}

/** The loader's virtual runtime chunk: export-all and CommonJS interop helpers. */
const runtime = {
  n: (source: Record<string, unknown>) => {
    const target: Record<string, unknown> = {}
    for (const key in source) Object.defineProperty(target, key, { get: () => source[key], enumerable: true })
    Object.defineProperty(target, Symbol.toStringTag, { value: 'Module' })
    return target
  },
  t: (factory: (module: { exports: unknown }, exports: unknown) => void) => {
    let module: { exports: unknown } | undefined
    const load = () => {
      if (!module) {
        module = { exports: {} }
        factory(module, module.exports)
      }
      return module.exports
    }
    return load
  },
  r: (source: Record<string, unknown>) => {
    if (source && (source as { __esModule?: boolean }).__esModule) return source
    const target: Record<string, unknown> = {}
    for (const key of Object.keys(source)) if (key !== 'default') Object.defineProperty(target, key, { get: () => source[key], enumerable: true })
    target.default = source
    return target
  },
}
const bare: Record<string, unknown> = {
  react: React,
  'react/jsx-runtime': jsxRuntime,
  'react-dom': ReactDOM,
  '@deepseek-ai/dsh-client-store': store,
}
/** Assets a Node surface never mounts (e.g. lazy syntax grammars). */
const unavailable = new Proxy({}, { get: () => undefined })

const scope = globalThis as unknown as { window?: { __ModuleLoader__?: unknown } }

interface LoadedFile {
  main: Record<string, unknown>
  chunks: Map<string, Record<string, unknown>>
}

const files = new Map<string, LoadedFile>()

function loadFile(path: string): LoadedFile {
  const cached = files.get(path)
  if (cached) return cached
  const source = readFileSync(path, 'utf8')
  scope.window ??= {}
  const previous = scope.window.__ModuleLoader__
  const registrations: Registration[] = []
  scope.window.__ModuleLoader__ = { load: (entry: Registration) => { registrations.push(entry) } }
  try {
    runInThisContext(source, { filename: path })
  } finally {
    scope.window.__ModuleLoader__ = previous
  }
  if (!registrations.length) throw new Error(`${path} did not register a module`)
  const chunks = new Map<string, Record<string, unknown>>()
  const loaded: LoadedFile = { main: {}, chunks }
  files.set(path, loaded)

  const resolve = (id: string): unknown => {
    if (id === './client.rolldown-runtime.js') return runtime
    if (id.startsWith('./')) {
      const key = id.slice(2)
      const registration = registrations.find(entry => (entry.chunk ?? entry.id) === key)
      if (registration) {
        let chunk = chunks.get(key)
        if (!chunk) {
          chunk = registration.factory(resolve)
          chunks.set(key, chunk)
        }
        return chunk
      }
      const sibling = join(dirname(path), key)
      return existsSync(sibling) ? loadFile(sibling).main : unavailable
    }
    return bare[id] ?? createRequire(import.meta.url)(id)
  }

  loaded.main = registrations[registrations.length - 1].factory(resolve)
  return loaded
}

/** Load the named browser bundle of an installed package once. */
export function loadBundle(pkg: string, file = 'client.js'): Record<string, unknown> {
  const manifest = createRequire(import.meta.url).resolve(`${pkg}/package.json`)
  return loadFile(join(dirname(manifest), 'lib', file)).main
}
