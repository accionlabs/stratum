import { useEffect, useRef, useState } from 'react'
import { useStore } from '../../state/store'
import { parseArch } from '../../core/parser'
import type { ParseError } from '../../core/types'
import { EXAMPLES } from '../../examples'
import { MonacoArch } from '../components/MonacoArch'
import { FileBar } from '../components/FileBar'

export function AuthorPanel() {
  const source = useStore((s) => s.source)
  const setSource = useStore((s) => s.setSource)

  const [draft, setDraft] = useState(source)
  const [errors, setErrors] = useState<ParseError[]>([])
  const [status, setStatus] = useState<{ name: string; count: number } | null>(null)
  const committedRef = useRef(source)

  // Pull external source changes (example loaded elsewhere) into the draft.
  useEffect(() => {
    if (source !== committedRef.current) {
      committedRef.current = source
      setDraft(source)
    }
  }, [source])

  // Debounced parse. On a parseable model, commit to the store (re-flows the 3D
  // view). On a fatal parse, show the error and keep the last good view.
  useEffect(() => {
    const t = setTimeout(() => {
      const doc = parseArch(draft)
      setErrors(doc.errors)
      const fatal = doc.blueprints.length === 0
      if (!fatal) {
        setStatus({ name: doc.name, count: doc.blueprints[0].services.length })
        committedRef.current = draft
        if (draft !== source) setSource(draft)
      } else {
        setStatus(null)
      }
    }, 300)
    return () => clearTimeout(t)
  }, [draft, source, setSource])

  const fatal = status === null

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-11 shrink-0 items-center gap-3 border-b border-studio-border bg-studio-panel px-3">
        <FileBar getText={() => draft} onLoad={setDraft} />
        <select
          className="rounded border border-studio-border bg-studio-panel2 px-2 py-1 text-xs text-studio-ink"
          value=""
          onChange={(e) => {
            const ex = EXAMPLES.find((x) => x.id === e.target.value)
            if (ex) setSource(ex.source)
          }}
        >
          <option value="">Load example…</option>
          {EXAMPLES.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.label}
            </option>
          ))}
        </select>
        <div className="ml-auto text-xs">
          {status && (
            <span className="text-studio-good" data-testid="parse-status">
              Parsed {status.name}: {status.count} services
            </span>
          )}
          {fatal && (
            <span className="text-studio-bad" data-testid="parse-status">
              Cannot parse: no system, blueprint, or catalog found
            </span>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <MonacoArch value={draft} onChange={setDraft} errors={errors} />
      </div>

      {errors.length > 0 && (
        <div className="max-h-40 shrink-0 overflow-auto border-t border-studio-border bg-studio-panel p-2">
          <div className="mb-1 text-[11px] font-semibold text-studio-bad">
            {errors.length} parse issue(s)
          </div>
          <ul className="flex flex-col gap-0.5 text-[11px] text-studio-muted">
            {errors.map((e, i) => (
              <li key={i}>
                {e.message}
                {e.token && <span className="text-studio-warn"> · near “{e.token}”</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
