import { useState } from 'react'
import { useStore } from '../../state/store'
import { AuthorPanel } from './AuthorPanel'
import { CatalogPanel } from './CatalogPanel'

type Tab = 'source' | 'blueprints'

// Authoring the architecture layer: the .arch source editor, plus the blueprint
// catalog / best-fit selection (folded in, since choosing and parameterizing a
// blueprint is part of authoring the architecture model).
export function AuthorArchitecturePanel() {
  const isCatalog = useStore((s) => s.document?.root === 'catalog')
  const [tab, setTab] = useState<Tab>('source')

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-1 border-b border-studio-border bg-studio-panel px-3 py-1.5">
        {(['source', 'blueprints'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded px-2.5 py-1 text-xs ${
              tab === t
                ? 'bg-studio-accent/20 text-studio-accent'
                : 'text-studio-muted hover:bg-studio-panel2'
            }`}
          >
            {t === 'source' ? 'Source' : 'Blueprints'}
          </button>
        ))}
        {tab === 'blueprints' && !isCatalog && (
          <span className="ml-2 text-[11px] text-studio-muted">
            Best-fit selection applies to catalog models.
          </span>
        )}
      </div>
      <div className="min-h-0 flex-1">
        {tab === 'source' ? <AuthorPanel layer="architecture" /> : <CatalogPanel />}
      </div>
    </div>
  )
}
