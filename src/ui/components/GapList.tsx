import { useStore } from '../../state/store'
import { selectCoverage } from '../../state/selectors'

// Forward-coverage gaps: functional needs the architecture does not (currently)
// realize, each with a human-readable reason.
export function GapList() {
  const report = useStore(selectCoverage)
  if (!report) return null

  if (report.gaps.length === 0) {
    return <p className="text-xs text-studio-good">Every outcome is realized by the architecture.</p>
  }

  return (
    <ul className="flex flex-col gap-1" data-testid="gap-list">
      {report.gaps.map((g) => (
        <li
          key={g.path.join('/')}
          className={`rounded border px-2 py-1 text-[11px] ${
            g.status === 'partial'
              ? 'border-studio-warn/50 bg-studio-warn/5'
              : 'border-studio-bad/50 bg-studio-bad/5'
          }`}
        >
          <div className={`font-medium ${g.status === 'partial' ? 'text-studio-warn' : 'text-studio-bad'}`}>
            {g.path.join(' › ')}
          </div>
          <div className="text-studio-muted">{g.detail}</div>
        </li>
      ))}
    </ul>
  )
}
