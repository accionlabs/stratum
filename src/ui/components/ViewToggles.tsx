import { useStore } from '../../state/store'
import type { ViewState } from '../../state/store'

const TOGGLES: { key: keyof ViewState; label: string }[] = [
  { key: 'shapes', label: 'Shapes' },
  { key: 'labels', label: 'Labels' },
  { key: 'planes', label: 'Layer planes' },
  { key: 'domains', label: 'Domain volumes' },
  { key: 'events', label: 'Event backbone' },
]

export function ViewToggles() {
  const view = useStore((s) => s.view)
  const setView = useStore((s) => s.setView)
  return (
    <div className="flex flex-col gap-2">
      {TOGGLES.map((t) => (
        <label key={t.key} className="flex items-center justify-between text-xs text-studio-ink">
          <span>{t.label}</span>
          <input
            type="checkbox"
            className="h-4 w-4 accent-studio-accent"
            checked={view[t.key]}
            onChange={(e) => setView({ [t.key]: e.target.checked })}
          />
        </label>
      ))}
    </div>
  )
}
