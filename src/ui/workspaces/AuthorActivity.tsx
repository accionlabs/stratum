import { useState, type ReactNode } from 'react'
import type { ActiveLayer } from '../../state/store'
import { AuthorPanel } from './AuthorPanel'
import { AuthorArchitecturePanel } from './AuthorArchitecturePanel'
import { Viewport } from '../components/Viewport'
import { FunctionalViewport } from '../components/FunctionalViewport'

// The Author activity: a split of the layer's DSL editor (left) and a live 3D
// preview of the same layer (right). Both read one store, so editing the source
// re-flows the preview on a short debounce. The preview can be collapsed.
export function AuthorActivity({ layer }: { layer: ActiveLayer }) {
  const [split, setSplit] = useState(true)

  let editor: ReactNode
  let preview: ReactNode = null
  let note = 'The editor and the 3D preview update live as you type.'

  if (layer === 'architecture') {
    editor = <AuthorArchitecturePanel />
    preview = <Viewport />
  } else if (layer === 'functional') {
    editor = <AuthorPanel layer="functional" />
    preview = <FunctionalViewport />
  } else if (layer === 'config') {
    editor = <AuthorPanel layer="config" />
    preview = <Viewport />
    note = 'Configuration reshapes every sub-model; the preview shows the architecture live.'
  } else {
    editor = (
      <div className="grid h-full place-items-center text-sm text-studio-muted">
        Design authoring — coming with the Design DSL.
      </div>
    )
  }

  const canSplit = preview !== null
  const showPreview = split && canSplit

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-8 shrink-0 items-center gap-2 border-b border-studio-border bg-studio-panel px-2">
        <span className="mr-auto truncate text-[11px] text-studio-muted">{note}</span>
        {canSplit &&
          (['split', 'editor'] as const).map((m) => {
            const active = (m === 'split') === split
            return (
              <button
                key={m}
                type="button"
                onClick={() => setSplit(m === 'split')}
                className={`rounded px-2 py-0.5 text-[11px] ${
                  active
                    ? 'bg-studio-accent/20 text-studio-accent'
                    : 'text-studio-muted hover:bg-studio-panel2'
                }`}
              >
                {m === 'split' ? 'Split' : 'Editor'}
              </button>
            )
          })}
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">{editor}</div>
        {showPreview && (
          <div className="relative min-w-0 flex-1 border-l border-studio-border bg-studio-bg">
            {preview}
          </div>
        )}
      </div>
    </div>
  )
}
