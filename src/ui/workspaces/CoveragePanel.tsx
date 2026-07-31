import { useState, type ReactNode } from 'react'
import { useStore } from '../../state/store'
import { selectFuncValidation, selectFunctional } from '../../state/selectors'
import { CoverageTiles } from '../components/CoverageTiles'
import { CoverageTree } from '../components/CoverageTree'
import { TraceabilityMatrix } from '../components/TraceabilityMatrix'
import { GapList } from '../components/GapList'
import { OrphanList } from '../components/OrphanList'
import type { MapTarget } from '../../core/functional/types'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-studio-border bg-studio-panel p-3">
      <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-studio-muted uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

function ValidationList() {
  const findings = useStore(selectFuncValidation)
  if (!findings || findings.length === 0) {
    return <p className="text-xs text-studio-good">Functional model passes the ontology guardrails.</p>
  }
  return (
    <ul className="flex flex-col gap-0.5 text-[11px]">
      {findings.map((f, i) => (
        <li key={i} className={f.severity === 'error' ? 'text-studio-bad' : 'text-studio-warn'}>
          {f.rule}: {f.message}
        </li>
      ))}
    </ul>
  )
}

export function CoveragePanel() {
  const doc = useStore(selectFunctional)
  const setActivity = useStore((s) => s.setActivity)
  const setActiveLayer = useStore((s) => s.setActiveLayer)
  const activeBlueprint = useStore((s) => s.activeBlueprint)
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
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-studio-border bg-studio-panel p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs text-studio-muted">
            {doc.name}
            {activeBlueprint && (
              <>
                {' '}
                vs architecture <span className="text-studio-ink">{activeBlueprint}</span>
              </>
            )}
          </span>
        </div>
        <CoverageTiles />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-2 gap-4 overflow-auto p-4">
        <div className="flex flex-col gap-4">
          <Section title="Functional ontology (coverage)">
            <CoverageTree
              selectedPath={selected?.path ?? null}
              onSelect={(path, targets) => setSelected({ path, targets })}
            />
          </Section>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="Traceability matrix">
            <TraceabilityMatrix />
          </Section>
          <Section title="Coverage gaps">
            <GapList />
          </Section>
          <Section title="Orphan services (reverse coverage)">
            <OrphanList />
          </Section>
          <Section title="Guardrails">
            <ValidationList />
          </Section>
        </div>
      </div>
    </div>
  )
}
