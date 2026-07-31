import { lazy, Suspense, useEffect, useState } from 'react'
import { useStore } from './state/store'
import type { Activity, ActiveLayer } from './state/store'
import { LAYER_ORDER, type LayerKind } from './app/application'
import { EXAMPLE_APPS } from './examples/apps'
import { AppConfigPanel } from './ui/components/AppConfigPanel'
import { ExplorePanel } from './ui/workspaces/ExplorePanel'
import { GeneratePanel } from './ui/workspaces/GeneratePanel'
import { ValidatePanel } from './ui/workspaces/ValidatePanel'
import { FunctionalPanel } from './ui/workspaces/FunctionalPanel'

// The Author editors pull in Monaco (large), so they are code-split and loaded
// only when the Author activity is opened - keeping the initial bundle small.
const AuthorPanel = lazy(() =>
  import('./ui/workspaces/AuthorPanel').then((m) => ({ default: m.AuthorPanel })),
)
const AuthorArchitecturePanel = lazy(() =>
  import('./ui/workspaces/AuthorArchitecturePanel').then((m) => ({
    default: m.AuthorArchitecturePanel,
  })),
)

const ACTIVITIES: { id: Activity; label: string }[] = [
  { id: 'author', label: 'Author' },
  { id: 'visualize', label: 'Visualize' },
  { id: 'validate', label: 'Validate' },
  { id: 'generate', label: 'Generate' },
]

const LAYER_LABEL: Record<ActiveLayer, string> = {
  functional: 'Functional',
  architecture: 'Architecture',
  design: 'Design',
  relationships: 'Relationships',
  config: 'Configuration',
}

interface LayerTab {
  layer: ActiveLayer
  label: string
  enabled: boolean
}

// The layer tabs available within each activity.
function layerTabs(activity: Activity, present: LayerKind[]): LayerTab[] {
  const has = (l: LayerKind) => present.includes(l)
  switch (activity) {
    case 'author':
      return [
        { layer: 'config', label: 'Configuration', enabled: true },
        { layer: 'functional', label: 'Functional', enabled: true },
        { layer: 'architecture', label: 'Architecture', enabled: true },
        { layer: 'design', label: 'Design', enabled: false },
      ]
    case 'visualize':
      return [
        { layer: 'functional', label: 'Functional', enabled: has('functional') },
        { layer: 'architecture', label: 'Architecture', enabled: has('architecture') },
        { layer: 'relationships', label: 'Relationships', enabled: has('architecture') && has('functional') },
        { layer: 'design', label: 'Design', enabled: false },
      ]
    case 'validate':
      return [
        { layer: 'functional', label: 'Functional', enabled: has('functional') },
        { layer: 'architecture', label: 'Architecture', enabled: has('architecture') },
        { layer: 'relationships', label: 'Coverage', enabled: has('architecture') && has('functional') },
      ]
    case 'generate':
      return [{ layer: 'architecture', label: 'Architecture', enabled: has('architecture') }]
  }
}

function AppBar() {
  const applicationName = useStore((s) => s.applicationName)
  const layersPresent = useStore((s) => s.layersPresent)
  const loadApplication = useStore((s) => s.loadApplication)
  const knobCount = useStore((s) => s.configurator.length)
  const overrideCount = useStore((s) => Object.keys(s.overrides).length)
  const currentId = EXAMPLE_APPS.find((a) => a.application.name === applicationName)?.id ?? ''
  const [configOpen, setConfigOpen] = useState(false)

  return (
    <header className="relative flex h-12 shrink-0 items-center gap-4 border-b border-studio-border bg-studio-panel px-3">
      <span className="text-sm font-semibold text-studio-ink">Stratum Studio</span>
      <div className="flex items-center gap-2">
        <span className="text-[11px] text-studio-muted">Application</span>
        <select
          className="rounded border border-studio-border bg-studio-panel2 px-2 py-1 text-xs text-studio-ink"
          value={currentId}
          onChange={(e) => {
            const app = EXAMPLE_APPS.find((a) => a.id === e.target.value)
            if (app) loadApplication(app.application)
          }}
        >
          {EXAMPLE_APPS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.application.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-2">
        {LAYER_ORDER.map((l) => {
          const on = layersPresent.includes(l)
          return (
            <span
              key={l}
              className={`flex items-center gap-1 text-[11px] ${on ? 'text-studio-ink' : 'text-studio-muted/50'}`}
              title={on ? `${LAYER_LABEL[l]} model present` : `No ${LAYER_LABEL[l]} model yet`}
            >
              <span className={`h-2 w-2 rounded-full ${on ? 'bg-studio-accent' : 'border border-studio-muted/50'}`} />
              {LAYER_LABEL[l]}
            </span>
          )
        })}
      </div>

      {/* Application-level configuration: shared knobs that reshape every sub-model. */}
      <div className="relative ml-auto">
        <button
          type="button"
          onClick={() => setConfigOpen((o) => !o)}
          disabled={knobCount === 0}
          className={`rounded border border-studio-border px-2.5 py-1 text-xs ${
            knobCount === 0
              ? 'cursor-not-allowed text-studio-muted/50'
              : configOpen
                ? 'bg-studio-accent/20 text-studio-accent'
                : 'text-studio-ink hover:bg-studio-panel2'
          }`}
          title={knobCount === 0 ? 'This application defines no configuration' : 'Application configuration'}
        >
          Configuration
          {overrideCount > 0 && <span className="ml-1 text-studio-accent">· {overrideCount}</span>}
        </button>
        {configOpen && knobCount > 0 && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setConfigOpen(false)} />
            <div className="absolute right-0 z-20 mt-2 w-72 rounded-lg border border-studio-border bg-studio-panel p-3 shadow-xl">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-[11px] font-semibold tracking-wide text-studio-muted uppercase">
                  Configuration
                </h3>
                <span className="text-[10px] text-studio-muted">applies to all sub-models</span>
              </div>
              <AppConfigPanel />
            </div>
          </>
        )}
      </div>
    </header>
  )
}

function ActivityRail() {
  const activity = useStore((s) => s.activity)
  const setActivity = useStore((s) => s.setActivity)
  return (
    <nav className="flex w-20 shrink-0 flex-col items-stretch gap-1 border-r border-studio-border bg-studio-panel py-2">
      {ACTIVITIES.map((a) => (
        <button
          key={a.id}
          type="button"
          onClick={() => setActivity(a.id)}
          className={`mx-1 rounded px-1 py-2 text-[11px] font-medium transition-colors ${
            activity === a.id
              ? 'bg-studio-accent/15 text-studio-accent'
              : 'text-studio-muted hover:bg-studio-panel2 hover:text-studio-ink'
          }`}
        >
          {a.label}
        </button>
      ))}
    </nav>
  )
}

function LayerTabsBar({ tabs }: { tabs: LayerTab[] }) {
  const activeLayer = useStore((s) => s.activeLayer)
  const setActiveLayer = useStore((s) => s.setActiveLayer)
  return (
    <div className="flex h-9 shrink-0 items-center gap-1 border-b border-studio-border bg-studio-panel px-2">
      {tabs.map((t) => (
        <button
          key={t.layer}
          type="button"
          disabled={!t.enabled}
          onClick={() => setActiveLayer(t.layer)}
          className={`rounded px-2.5 py-1 text-xs transition-colors ${
            activeLayer === t.layer && t.enabled
              ? 'bg-studio-accent/20 text-studio-accent'
              : t.enabled
                ? 'text-studio-muted hover:bg-studio-panel2 hover:text-studio-ink'
                : 'cursor-not-allowed text-studio-muted/40'
          }`}
          title={t.enabled ? undefined : 'no model for this layer yet'}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

function ComingSoon({ label }: { label: string }) {
  return <div className="grid h-full place-items-center text-sm text-studio-muted">{label}</div>
}

function Cell({ activity, layer }: { activity: Activity; layer: ActiveLayer }) {
  if (activity === 'generate') return <GeneratePanel />
  if (activity === 'validate') return <ValidatePanel layer={layer} />
  if (activity === 'author') {
    if (layer === 'config') return <AuthorPanel key="config" layer="config" />
    if (layer === 'architecture') return <AuthorArchitecturePanel />
    if (layer === 'functional') return <AuthorPanel key="func" layer="functional" />
    return <ComingSoon label="Design authoring — coming with the Design DSL." />
  }
  // visualize
  if (layer === 'architecture') return <ExplorePanel />
  if (layer === 'functional') return <FunctionalPanel />
  if (layer === 'relationships')
    return <ComingSoon label="Cross-layer relationships scene — functional tree above the architecture city (next)." />
  return <ComingSoon label="Design visualization — coming with the Design DSL." />
}

export default function App() {
  const activity = useStore((s) => s.activity)
  const activeLayer = useStore((s) => s.activeLayer)
  const layersPresent = useStore((s) => s.layersPresent)
  const setActiveLayer = useStore((s) => s.setActiveLayer)

  const tabs = layerTabs(activity, layersPresent)

  // Keep the active layer valid for the current activity.
  useEffect(() => {
    const current = tabs.find((t) => t.layer === activeLayer)
    if (!current || !current.enabled) {
      const fallback = tabs.find((t) => t.enabled)
      if (fallback && fallback.layer !== activeLayer) setActiveLayer(fallback.layer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity, layersPresent, activeLayer])

  const effective = tabs.find((t) => t.layer === activeLayer)?.enabled ? activeLayer : tabs.find((t) => t.enabled)?.layer

  return (
    <div className="flex h-full flex-col">
      <AppBar />
      <div className="flex min-h-0 flex-1">
        <ActivityRail />
        <main className="flex min-w-0 flex-1 flex-col">
          {tabs.length > 1 && <LayerTabsBar tabs={tabs} />}
          <div className="min-h-0 flex-1">
            <Suspense fallback={<ComingSoon label="Loading editor…" />}>
              {effective ? <Cell activity={activity} layer={effective} /> : <ComingSoon label="Nothing to show." />}
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  )
}
