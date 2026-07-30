import { useStore } from '../../state/store'
import { selectReport, selectResolved } from '../../state/selectors'

export function ConformancePanel() {
  const resolved = useStore(selectResolved)
  const report = useStore(selectReport)
  const selected = useStore((s) => s.selectedConnection)
  const onSelect = useStore((s) => s.selectConnection)
  if (!resolved || !report) return null

  const errorCount = report.findings.filter((f) => f.severity === 'error').length

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-studio-ink">Conformance</span>
        <span
          className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
            report.pass
              ? 'bg-studio-good/15 text-studio-good'
              : 'bg-studio-bad/15 text-studio-bad'
          }`}
        >
          {report.pass ? 'PASS' : `${errorCount + report.cycles.length} issue(s)`}
        </span>
      </div>

      {report.findings.length === 0 && report.cycles.length === 0 && (
        <p className="text-xs text-studio-muted">No violations.</p>
      )}

      <ul className="flex flex-col gap-1">
        {report.findings.map((f, idx) => {
          const syncIndex = resolved.sync.findIndex(
            (c) => c.from === f.from && c.to === f.to,
          )
          const isSelected = selected === syncIndex && syncIndex >= 0
          return (
            <li key={idx}>
              <button
                type="button"
                onClick={() => onSelect(isSelected ? null : syncIndex)}
                className={`w-full rounded border px-2 py-1 text-left text-[11px] transition-colors ${
                  isSelected
                    ? 'border-studio-warn bg-studio-warn/10'
                    : 'border-studio-border hover:bg-studio-panel2'
                }`}
              >
                <div
                  className={`font-medium ${f.severity === 'error' ? 'text-studio-bad' : 'text-studio-warn'}`}
                >
                  {f.rule}
                </div>
                <div className="text-studio-muted">
                  {f.from} → {f.to}
                </div>
              </button>
            </li>
          )
        })}
        {report.cycles.map((cycle, idx) => (
          <li
            key={`cycle-${idx}`}
            className="rounded border border-studio-bad/50 bg-studio-bad/10 px-2 py-1 text-[11px]"
          >
            <div className="font-medium text-studio-bad">no-cyclic-context-dependencies</div>
            <div className="text-studio-muted">{cycle.join(' → ')} → {cycle[0]}</div>
          </li>
        ))}
      </ul>
    </div>
  )
}
