import { useState, type ReactNode } from 'react'
import { useStore } from '../../state/store'
import { selectFunctional } from '../../state/selectors'
import { FunctionalViewport } from '../components/FunctionalViewport'
import { FunctionalStatTiles } from '../components/FunctionalStatTiles'
import { FunctionalViewToggles } from '../components/FunctionalViewToggles'
import { FunctionalLegend } from '../components/FunctionalLegend'
import { CoverageTree } from '../components/CoverageTree'
import { ConfigSection } from '../components/ConfigSection'
import type { MapTarget } from '../../core/functional/types'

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

// The functional ontology explorer: a full 3D city of Persona -> Outcome ->
// Scenario -> Step -> Action, with the same visual treatment as the
// architecture Explore workspace.
export function FunctionalPanel() {
  const doc = useStore(selectFunctional)
  const setActivity = useStore((s) => s.setActivity)
  const setActiveLayer = useStore((s) => s.setActiveLayer)
  const [selected, setSelected] = useState<{ path: string; targets: MapTarget[] } | null>(null)

  if (!doc || doc.personas.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-studio-muted">
        <p>This application has no functional model yet.</p>
        <button
          type="button"
          onClick={() => {
            setActivity('author')
            setActiveLayer('functional')
          }}
          className="rounded bg-studio-accent/20 px-3 py-1.5 text-xs font-medium text-studio-accent hover:bg-studio-accent/30"
        >
          Author a functional model
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1 bg-studio-bg">
          <FunctionalViewport />
        </div>
        <div className="h-52 shrink-0 overflow-auto border-t border-studio-border bg-studio-panel p-2">
          <CoverageTree
            selectedPath={selected?.path ?? null}
            onSelect={(path, targets) => setSelected({ path, targets })}
          />
        </div>
      </div>

      <aside className="w-80 shrink-0 overflow-y-auto border-l border-studio-border bg-studio-panel">
        <ConfigSection />
        <Section title="Metrics">
          <FunctionalStatTiles />
        </Section>
        <Section title="View">
          <FunctionalViewToggles />
        </Section>
        <Section title="Legend">
          <FunctionalLegend />
        </Section>
      </aside>
    </div>
  )
}
