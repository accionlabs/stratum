// The single Zustand store: the source of truth for the studio. It is organized
// around an Application (a container of per-layer models) navigated by two axes:
// an Activity (author / visualize / validate / generate) and an active Layer
// (functional / architecture / design / relationships). Derived values are
// computed by memoized selectors (selectors.ts) so they cannot drift.
import { create } from 'zustand'
import { parseArch } from '../core/parser'
import type { ArchDocument, Knob, Requirement, VarValue } from '../core/types'
import { parseFunctional } from '../core/functional/parser'
import type { FunctionalDoc } from '../core/functional/types'
import type { Application, LayerKind } from '../app/application'
import { parseConfiguration, presentLayers } from '../app/application'
import { DEFAULT_APP } from '../examples/apps'

export type Activity = 'author' | 'visualize' | 'validate' | 'generate'
export type ActiveLayer = LayerKind | 'relationships' | 'config'

export interface ViewState {
  shapes: boolean
  labels: boolean
  planes: boolean
  domains: boolean
  events: boolean
}

// View toggles for the functional ontology explorer.
export interface FuncViewState {
  shapes: boolean
  labels: boolean
  planes: boolean
  personas: boolean
  edges: boolean
  coverage: boolean
}

export interface StudioState {
  // application context
  applicationName: string
  layersPresent: LayerKind[]

  // application-level parametric configuration (shared by every sub-model)
  configSource: string
  configVariables: Record<string, VarValue>
  configurator: Knob[]
  overrides: Record<string, number> // knob values, applied to the whole application

  // architecture layer
  source: string
  document: ArchDocument | null
  activeBlueprint: string | null
  requirementName: string | null
  requirementDraft: Requirement | null

  // functional layer
  funcSource: string
  funcDocument: FunctionalDoc | null

  // ui
  view: ViewState
  funcView: FuncViewState
  selectedConnection: number | null
  activity: Activity
  activeLayer: ActiveLayer

  // actions
  loadApplication(app: Application): void
  setSource(src: string): void
  setActiveBlueprint(name: string): void
  setOverride(variable: string, value: number): void
  setView(patch: Partial<ViewState>): void
  setFuncView(patch: Partial<FuncViewState>): void
  selectConnection(id: number | null): void
  setRequirement(req: Requirement): void
  setFuncSource(src: string): void
  setConfigSource(src: string): void
  setActivity(a: Activity): void
  setActiveLayer(l: ActiveLayer): void
}

const DEFAULT_VIEW: ViewState = {
  shapes: true,
  labels: true,
  planes: true,
  domains: true,
  events: true,
}

const DEFAULT_FUNC_VIEW: FuncViewState = {
  shapes: true,
  labels: true,
  planes: true,
  personas: true,
  edges: true,
  coverage: true,
}

function pickActiveBlueprint(doc: ArchDocument): string | null {
  if (doc.blueprints.length === 0) return null
  const sel = doc.catalog?.selections[0]
  if (sel && sel.candidates.length > 0) return sel.candidates[0]
  return doc.blueprints[0].name
}

function firstRequirement(doc: ArchDocument): Requirement | null {
  return doc.catalog?.requirements[0] ?? null
}

function cloneRequirement(req: Requirement | null): Requirement | null {
  if (!req) return null
  return {
    name: req.name,
    description: req.description,
    needs: req.needs.map((n) => ({ dimension: n.dimension, value: { ...n.value } })),
  }
}

// Re-parse the architecture source into its dependent fields. Overrides are NOT
// reset here (they are application-level configuration, not architecture state).
function loadArchSource(src: string): Partial<StudioState> {
  const document = src.trim() ? parseArch(src) : null
  const req = document ? firstRequirement(document) : null
  return {
    source: src,
    document,
    activeBlueprint: document ? pickActiveBlueprint(document) : null,
    requirementName: req?.name ?? null,
    requirementDraft: cloneRequirement(req),
    selectedConnection: null,
  }
}

// Populate the store from an Application: its shared configuration, its layer
// sources, and a fresh (empty) override set.
function applyApplication(app: Application): Partial<StudioState> {
  const archSrc = app.layers.architecture?.source ?? ''
  const funcSrc = app.layers.functional?.source ?? ''
  return {
    applicationName: app.name,
    layersPresent: presentLayers(app),
    configSource: app.configuration.source,
    configVariables: app.configuration.variables,
    configurator: app.configuration.configurator,
    overrides: {},
    ...loadArchSource(archSrc),
    funcSource: funcSrc,
    funcDocument: funcSrc.trim() ? parseFunctional(funcSrc) : null,
  }
}

// Choose a sensible initial active layer for a freshly loaded application.
function initialLayer(app: Application): ActiveLayer {
  const present = presentLayers(app)
  if (present.includes('architecture')) return 'architecture'
  return present[0] ?? 'architecture'
}

export const useStore = create<StudioState>((set) => ({
  ...(applyApplication(DEFAULT_APP.application) as StudioState),
  view: DEFAULT_VIEW,
  funcView: DEFAULT_FUNC_VIEW,
  activity: 'visualize',
  activeLayer: initialLayer(DEFAULT_APP.application),

  loadApplication(app) {
    set({ ...applyApplication(app), activeLayer: initialLayer(app) })
  },
  setSource(src) {
    set(loadArchSource(src))
  },
  setActiveBlueprint(name) {
    // Overrides are application-level configuration, so they persist across
    // blueprint switches.
    set({ activeBlueprint: name, selectedConnection: null })
  },
  setOverride(variable, value) {
    set((s) => ({ overrides: { ...s.overrides, [variable]: value } }))
  },
  setView(patch) {
    set((s) => ({ view: { ...s.view, ...patch } }))
  },
  setFuncView(patch) {
    set((s) => ({ funcView: { ...s.funcView, ...patch } }))
  },
  selectConnection(id) {
    set({ selectedConnection: id })
  },
  setRequirement(req) {
    set({ requirementName: req.name, requirementDraft: req })
  },
  setFuncSource(src) {
    set({ funcSource: src, funcDocument: src.trim() ? parseFunctional(src) : null })
  },
  setConfigSource(src) {
    // Editing the configuration re-parses the shared variables + knobs. Overrides
    // (current knob values) are preserved.
    const cfg = parseConfiguration(src)
    set({ configSource: src, configVariables: cfg.variables, configurator: cfg.configurator })
  },
  setActivity(a) {
    set({ activity: a })
  },
  setActiveLayer(l) {
    set({ activeLayer: l })
  },
}))
