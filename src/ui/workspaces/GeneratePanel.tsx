import { useMemo, useState } from 'react'
import JSZip from 'jszip'
import { useStore } from '../../state/store'
import { selectArtifacts } from '../../state/selectors'
import type { FileArtifact } from '../../core/types'
import type { OutputKind } from '../../core/generate'

const KIND_LABELS: { id: OutputKind; label: string }[] = [
  { id: 'manifests', label: 'Manifests' },
  { id: 'contracts', label: 'Contracts' },
  { id: 'conformanceTests', label: 'Conformance tests' },
  { id: 'bom', label: 'Bill of materials' },
]

function kindOf(path: string): OutputKind {
  if (path.startsWith('manifests/')) return 'manifests'
  if (path.startsWith('contracts/')) return 'contracts'
  if (path.startsWith('conformance/')) return 'conformanceTests'
  return 'bom'
}

export function GeneratePanel() {
  const artifacts = useStore(selectArtifacts)
  const [enabled, setEnabled] = useState<Record<OutputKind, boolean>>({
    manifests: true,
    contracts: true,
    conformanceTests: true,
    bom: true,
  })
  const [selectedPath, setSelectedPath] = useState<string | null>(null)

  const visible: FileArtifact[] = useMemo(
    () => (artifacts ?? []).filter((f) => enabled[kindOf(f.path)]),
    [artifacts, enabled],
  )

  if (!artifacts) {
    return (
      <div className="grid h-full place-items-center text-sm text-studio-muted">
        No resolved model to generate from.
      </div>
    )
  }

  const current = visible.find((f) => f.path === selectedPath) ?? visible[0] ?? null

  async function download() {
    const zip = new JSZip()
    for (const f of visible) zip.file(f.path, f.content)
    const blob = await zip.generateAsync({ type: 'blob' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'stratum-artifacts.zip'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex h-full min-h-0">
      <aside className="flex w-72 shrink-0 flex-col border-r border-studio-border bg-studio-panel">
        <div className="border-b border-studio-border p-3">
          <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-studio-muted uppercase">
            Outputs
          </h3>
          <div className="flex flex-col gap-2">
            {KIND_LABELS.map((k) => (
              <label key={k.id} className="flex items-center justify-between text-xs text-studio-ink">
                <span>{k.label}</span>
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-studio-accent"
                  checked={enabled[k.id]}
                  onChange={(e) => setEnabled((s) => ({ ...s, [k.id]: e.target.checked }))}
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={download}
            disabled={visible.length === 0}
            className="mt-3 w-full rounded bg-studio-accent/20 px-2 py-1.5 text-xs font-medium text-studio-accent hover:bg-studio-accent/30 disabled:opacity-40"
          >
            Download {visible.length} file(s) as zip
          </button>
        </div>

        <ul className="min-h-0 flex-1 overflow-auto p-2">
          {visible.map((f) => (
            <li key={f.path}>
              <button
                type="button"
                onClick={() => setSelectedPath(f.path)}
                className={`w-full truncate rounded px-2 py-1 text-left text-[11px] ${
                  current?.path === f.path
                    ? 'bg-studio-panel2 text-studio-ink'
                    : 'text-studio-muted hover:bg-studio-panel2'
                }`}
                title={f.path}
              >
                {f.path}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <div className="min-w-0 flex-1 overflow-auto bg-studio-bg p-3">
        {current ? (
          <>
            <div className="mb-2 text-[11px] text-studio-muted">
              {current.path} · {current.language}
            </div>
            <pre className="overflow-auto rounded border border-studio-border bg-studio-panel p-3 text-[12px] leading-relaxed text-studio-ink">
              <code>{current.content}</code>
            </pre>
          </>
        ) : (
          <div className="grid h-full place-items-center text-sm text-studio-muted">
            Select an output kind to preview files.
          </div>
        )}
      </div>
    </div>
  )
}
