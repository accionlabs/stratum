import { useStore } from './state/store'
import type { Workspace } from './state/store'
import { EXAMPLES } from './examples'
import { ExplorePanel } from './ui/workspaces/ExplorePanel'
import { AuthorPanel } from './ui/workspaces/AuthorPanel'
import { CatalogPanel } from './ui/workspaces/CatalogPanel'
import { GeneratePanel } from './ui/workspaces/GeneratePanel'

const WORKSPACES: { id: Workspace; label: string }[] = [
  { id: 'author', label: 'Author' },
  { id: 'explore', label: 'Explore' },
  { id: 'catalog', label: 'Catalog' },
  { id: 'generate', label: 'Generate' },
]

function LeftRail() {
  const workspace = useStore((s) => s.workspace)
  const setWorkspace = useStore((s) => s.setWorkspace)
  return (
    <nav className="flex w-16 shrink-0 flex-col items-stretch gap-1 border-r border-studio-border bg-studio-panel py-2">
      {WORKSPACES.map((w) => (
        <button
          key={w.id}
          type="button"
          onClick={() => setWorkspace(w.id)}
          className={`mx-1 rounded px-1 py-2 text-[11px] font-medium transition-colors ${
            workspace === w.id
              ? 'bg-studio-accent/15 text-studio-accent'
              : 'text-studio-muted hover:bg-studio-panel2 hover:text-studio-ink'
          }`}
        >
          {w.label}
        </button>
      ))}
    </nav>
  )
}

function TopBar() {
  const source = useStore((s) => s.source)
  const setSource = useStore((s) => s.setSource)
  const doc = useStore((s) => s.document)
  const active = EXAMPLES.find((e) => e.source === source)?.id ?? ''
  return (
    <header className="flex h-11 shrink-0 items-center gap-3 border-b border-studio-border bg-studio-panel px-3">
      <span className="text-sm font-semibold text-studio-ink">Stratum Studio</span>
      <select
        className="rounded border border-studio-border bg-studio-panel2 px-2 py-1 text-xs text-studio-ink"
        value={active}
        onChange={(e) => {
          const ex = EXAMPLES.find((x) => x.id === e.target.value)
          if (ex) setSource(ex.source)
        }}
      >
        <option value="" disabled>
          Load example…
        </option>
        {EXAMPLES.map((ex) => (
          <option key={ex.id} value={ex.id}>
            {ex.label}
          </option>
        ))}
      </select>
      {doc && (
        <span className="text-xs text-studio-muted">
          {doc.name} · {doc.blueprints[0]?.services.length ?? 0} services
          {doc.errors.length > 0 && (
            <span className="ml-2 text-studio-bad">{doc.errors.length} parse error(s)</span>
          )}
        </span>
      )}
    </header>
  )
}

export default function App() {
  const workspace = useStore((s) => s.workspace)
  return (
    <div className="flex h-full flex-col">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <LeftRail />
        <main className="min-w-0 flex-1">
          {workspace === 'explore' && <ExplorePanel />}
          {workspace === 'author' && <AuthorPanel />}
          {workspace === 'catalog' && <CatalogPanel />}
          {workspace === 'generate' && <GeneratePanel />}
        </main>
      </div>
    </div>
  )
}
