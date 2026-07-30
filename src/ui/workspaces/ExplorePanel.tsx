import type { ReactNode } from 'react'
import { useStore } from '../../state/store'
import { Viewport } from '../components/Viewport'
import { Elevation2D } from '../components/Elevation2D'
import { KnobsPanel } from '../components/KnobsPanel'
import { ViewToggles } from '../components/ViewToggles'
import { ConformancePanel } from '../components/ConformancePanel'
import { StatTiles } from '../components/StatTiles'
import { Legend } from '../components/Legend'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-studio-border p-3">
      <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-studio-muted uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

function BlueprintSwitcher() {
  const doc = useStore((s) => s.document)
  const active = useStore((s) => s.activeBlueprint)
  const setActive = useStore((s) => s.setActiveBlueprint)
  if (!doc || doc.root !== 'catalog' || doc.blueprints.length < 2) return null
  return (
    <Section title="Blueprint">
      <select
        className="w-full rounded border border-studio-border bg-studio-panel2 px-2 py-1 text-xs text-studio-ink"
        value={active ?? ''}
        onChange={(e) => setActive(e.target.value)}
      >
        {doc.blueprints.map((b) => (
          <option key={b.name} value={b.name}>
            {b.name}
          </option>
        ))}
      </select>
    </Section>
  )
}

export function ExplorePanel() {
  return (
    <div className="flex h-full min-h-0">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1 bg-studio-bg">
          <Viewport />
        </div>
        <div className="h-52 shrink-0 overflow-auto border-t border-studio-border bg-studio-panel p-2">
          <Elevation2D />
        </div>
      </div>

      <aside className="w-80 shrink-0 overflow-y-auto border-l border-studio-border bg-studio-panel">
        <BlueprintSwitcher />
        <Section title="Metrics">
          <StatTiles />
        </Section>
        <Section title="Knobs">
          <KnobsPanel />
        </Section>
        <Section title="View">
          <ViewToggles />
        </Section>
        <Section title="Conformance">
          <ConformancePanel />
        </Section>
        <Section title="Legend">
          <Legend />
        </Section>
      </aside>
    </div>
  )
}
