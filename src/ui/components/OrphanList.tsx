import { useStore } from '../../state/store'
import { selectCoverage } from '../../state/selectors'

// Reverse coverage: active services that realize no functional need ("dead
// capability" candidates in the method).
export function OrphanList() {
  const report = useStore(selectCoverage)
  if (!report) return null

  if (report.orphans.length === 0) {
    return <p className="text-xs text-studio-good">Every active service realizes a functional need.</p>
  }

  return (
    <ul className="flex flex-wrap gap-1.5" data-testid="orphan-list">
      {report.orphans.map((name) => (
        <li
          key={name}
          className="rounded border border-studio-border bg-studio-panel2 px-1.5 py-0.5 text-[11px] text-studio-muted"
          title="active service with no functional mapping"
        >
          {name}
        </li>
      ))}
    </ul>
  )
}
