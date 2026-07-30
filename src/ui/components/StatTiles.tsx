import { useStore } from '../../state/store'
import { selectReport, selectResolved } from '../../state/selectors'

// Compact metric tiles: services, domains, calls, events, violations, kinds.
export function StatTiles() {
  const resolved = useStore(selectResolved)
  const report = useStore(selectReport)
  if (!resolved || !report) return null

  const domains = new Set(resolved.services.map((s) => s.context)).size
  const kinds = new Set(resolved.services.map((s) => s.kind)).size
  const violations =
    report.findings.filter((f) => f.severity === 'error').length + report.cycles.length

  const tiles: { label: string; value: number; bad?: boolean }[] = [
    { label: 'Services', value: resolved.services.length },
    { label: 'Domains', value: domains },
    { label: 'Calls', value: resolved.sync.length },
    { label: 'Events', value: resolved.events.length },
    { label: 'Violations', value: violations, bad: violations > 0 },
    { label: 'Kinds', value: kinds },
  ]

  return (
    <div className="grid grid-cols-3 gap-2" data-testid="stat-tiles">
      {tiles.map((t) => (
        <div
          key={t.label}
          className="rounded border border-studio-border bg-studio-panel2 px-2 py-1.5"
        >
          <div
            className={`text-lg font-semibold tabular-nums ${t.bad ? 'text-studio-bad' : 'text-studio-ink'}`}
          >
            {t.value}
          </div>
          <div className="text-[10px] tracking-wide text-studio-muted uppercase">
            {t.label}
          </div>
        </div>
      ))}
    </div>
  )
}
