// The Application container: a bundle of per-layer models (functional,
// architecture, later design) described by a manifest. An application is a
// folder with a stratum.app.json manifest; each layer maps to one or more files
// (concatenated in order), so a model can grow into multiple files over time.
import { parseArch } from '../core/parser'
import { parseFunctional } from '../core/functional/parser'
import type { ArchDocument, Knob, VarValue } from '../core/types'
import type { FunctionalDoc } from '../core/functional/types'

export type LayerKind = 'functional' | 'architecture' | 'design'
export const LAYER_ORDER: LayerKind[] = ['functional', 'architecture', 'design']

export interface AppManifest {
  name: string
  description?: string
  // application-level parametric configuration (shared by every sub-model)
  configuration?: string[]
  models: Partial<Record<LayerKind, string[]>>
}

// The application-level configuration: the shared variables and the curated
// knobs. Defined once at the application level so every sub-model (functional,
// architecture, design) is parametric over the same scope.
export interface AppConfiguration {
  source: string
  variables: Record<string, VarValue>
  configurator: Knob[]
}

// Parse a configuration source (variables { } and configurator { } blocks) by
// reusing the arch parser over a synthetic system body.
export function parseConfiguration(src: string): AppConfiguration {
  if (!src.trim()) return { source: src, variables: {}, configurator: [] }
  const doc = parseArch('system __config__ {\n' + src + '\n}')
  const bp = doc.blueprints[0]
  return {
    source: src,
    variables: bp?.variables ?? {},
    configurator: bp?.configurator ?? [],
  }
}

export interface LayerModel {
  source: string
  files: string[] // resolved paths that make up this layer
}
export interface Application {
  name: string
  description?: string
  configuration: AppConfiguration
  layers: Partial<Record<LayerKind, LayerModel>>
}

// Directory of a manifest path (keeps the trailing slash).
function dirOf(path: string): string {
  return path.replace(/[^/]*$/, '')
}

// Assemble an Application from a flat files map (path -> raw content) and the
// path of its manifest within that map. Multiple files per layer concatenate.
export function loadApplication(
  files: Record<string, string>,
  manifestPath: string,
): Application {
  const manifest = JSON.parse(files[manifestPath]) as AppManifest
  const root = dirOf(manifestPath)
  const layers: Application['layers'] = {}

  for (const layer of LAYER_ORDER) {
    const paths = manifest.models[layer]
    if (!paths || paths.length === 0) continue
    const resolved = paths.map((p) => root + p)
    const source = resolved.map((full) => files[full] ?? '').join('\n\n')
    if (source.trim()) layers[layer] = { source, files: resolved }
  }

  const configSource = (manifest.configuration ?? [])
    .map((p) => files[root + p] ?? '')
    .join('\n\n')

  return {
    name: manifest.name,
    description: manifest.description,
    configuration: parseConfiguration(configSource),
    layers,
  }
}

// Which layers the application actually carries.
export function presentLayers(app: Application): LayerKind[] {
  return LAYER_ORDER.filter((l) => app.layers[l] !== undefined)
}

// Parsed documents for an application's layers (null when the layer is absent).
export interface ParsedApplication {
  archDocument: ArchDocument | null
  funcDocument: FunctionalDoc | null
}
export function parseApplication(app: Application): ParsedApplication {
  return {
    archDocument: app.layers.architecture ? parseArch(app.layers.architecture.source) : null,
    funcDocument: app.layers.functional ? parseFunctional(app.layers.functional.source) : null,
  }
}
