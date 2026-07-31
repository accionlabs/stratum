import { useStore } from '../../state/store'
import { selectCoverage, selectFunctional } from '../../state/selectors'
import { childrenOf, type FuncNode, type MapTarget } from '../../core/functional/types'
import type { CoverageStatus } from '../../core/functional/coverage'

const STATUS_DOT: Record<CoverageStatus, string> = {
  covered: 'bg-studio-good',
  partial: 'bg-studio-warn',
  uncovered: 'bg-studio-bad',
}
const STATUS_TEXT: Record<CoverageStatus, string> = {
  covered: 'text-studio-ink',
  partial: 'text-studio-warn',
  uncovered: 'text-studio-bad',
}

function targetLabel(t: MapTarget): string {
  return t.kind === 'service' ? t.name : `${t.kind}:${t.name}`
}

interface Props {
  selectedPath: string | null
  onSelect: (path: string, targets: MapTarget[]) => void
}

export function CoverageTree({ selectedPath, onSelect }: Props) {
  const doc = useStore(selectFunctional)
  const report = useStore(selectCoverage)
  if (!doc || !report) return null

  const renderNode = (node: FuncNode, depth: number) => {
    const key = node.path.join('/')
    const nc = report.nodes[key]
    const status = nc?.status ?? 'uncovered'
    const isSelected = selectedPath === key
    const label = node.level === 'persona' ? (node as { role?: string }).role : undefined
    return (
      <div key={key}>
        <button
          type="button"
          onClick={() => onSelect(key, nc?.effectiveTargets ?? [])}
          className={`flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-xs ${
            isSelected ? 'bg-studio-panel2' : 'hover:bg-studio-panel2'
          }`}
          style={{ paddingLeft: 6 + depth * 16 }}
          title={nc?.reason ? `${status}: ${nc.reason}` : status}
        >
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_DOT[status]}`} aria-hidden />
          <span className="w-[68px] shrink-0 text-[9px] tracking-wide text-studio-muted uppercase">
            {node.level}
          </span>
          <span className={`truncate font-medium ${STATUS_TEXT[status]}`}>{node.name}</span>
          {label && <span className="truncate text-[10px] text-studio-muted">{label}</span>}
          {node.realizedBy.length > 0 && (
            <span className="ml-auto shrink-0 truncate text-[10px] text-studio-accent">
              → {node.realizedBy.map(targetLabel).join(', ')}
            </span>
          )}
        </button>
        {childrenOf(node).map((c) => renderNode(c, depth + 1))}
      </div>
    )
  }

  return (
    <div className="flex flex-col" data-testid="coverage-tree">
      {doc.personas.map((p) => renderNode(p, 0))}
    </div>
  )
}
