// The single Zustand store: the source of truth for the studio. Derived values
// (resolved model, layout, conformance, ranking, artifacts) are NOT stored -
// they are computed by memoized selectors (selectors.ts) so they cannot drift.
import { create } from 'zustand'
import { parseArch } from '../core/parser'
import type { ArchDocument, Requirement } from '../core/types'
import { DEFAULT_EXAMPLE } from '../examples'

export type Workspace = 'author' | 'explore' | 'catalog' | 'generate'

export interface ViewState {
  shapes: boolean
  labels: boolean
  planes: boolean
  domains: boolean
  events: boolean
}

export interface StudioState {
  // source of truth
  source: string
  document: ArchDocument | null
  activeBlueprint: string | null
  overrides: Record<string, number>
  requirementName: string | null
  requirementDraft: Requirement | null
  view: ViewState
  selectedConnection: number | null
  workspace: Workspace

  // actions
  setSource(src: string): void
  parse(): void
  setActiveBlueprint(name: string): void
  setOverride(variable: string, value: number): void
  setView(patch: Partial<ViewState>): void
  selectConnection(id: number | null): void
  setRequirement(req: Requirement): void
  setWorkspace(w: Workspace): void
}

const DEFAULT_VIEW: ViewState = {
  shapes: true,
  labels: true,
  planes: true,
  domains: true,
  events: true,
}

// Choose the initially active blueprint for a freshly parsed document.
function pickActiveBlueprint(doc: ArchDocument): string | null {
  if (doc.blueprints.length === 0) return null
  // For a catalog, prefer the blueprint named by a selection, else the first.
  const sel = doc.catalog?.selections[0]
  if (sel && sel.candidates.length > 0) return sel.candidates[0]
  return doc.blueprints[0].name
}

function firstRequirement(doc: ArchDocument): Requirement | null {
  return doc.catalog?.requirements[0] ?? null
}

// Deep-clone a requirement so the editable draft is independent of the document.
function cloneRequirement(req: Requirement | null): Requirement | null {
  if (!req) return null
  return {
    name: req.name,
    description: req.description,
    needs: req.needs.map((n) => ({ dimension: n.dimension, value: { ...n.value } })),
  }
}

function loadDocument(src: string): Partial<StudioState> {
  const document = parseArch(src)
  const req = firstRequirement(document)
  return {
    source: src,
    document,
    activeBlueprint: pickActiveBlueprint(document),
    overrides: {},
    requirementName: req?.name ?? null,
    requirementDraft: cloneRequirement(req),
    selectedConnection: null,
  }
}

export const useStore = create<StudioState>((set, get) => ({
  ...(loadDocument(DEFAULT_EXAMPLE.source) as StudioState),
  view: DEFAULT_VIEW,
  workspace: 'explore',

  setSource(src) {
    set(loadDocument(src))
  },
  parse() {
    set(loadDocument(get().source))
  },
  setActiveBlueprint(name) {
    // Switching blueprints resets knob overrides (they are per-blueprint).
    set({ activeBlueprint: name, overrides: {}, selectedConnection: null })
  },
  setOverride(variable, value) {
    set((s) => ({ overrides: { ...s.overrides, [variable]: value } }))
  },
  setView(patch) {
    set((s) => ({ view: { ...s.view, ...patch } }))
  },
  selectConnection(id) {
    set({ selectedConnection: id })
  },
  setRequirement(req) {
    set({ requirementName: req.name, requirementDraft: req })
  },
  setWorkspace(w) {
    set({ workspace: w })
  },
}))
