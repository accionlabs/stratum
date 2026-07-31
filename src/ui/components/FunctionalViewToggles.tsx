import { useStore } from '../../state/store'
import type { FuncViewState } from '../../state/store'

const TOGGLES: { key: keyof FuncViewState; label: string }[] = [
  { key: 'shapes', label: 'Entity shapes' },
  { key: 'labels', label: 'Labels' },
  { key: 'planes', label: 'Level tiers' },
  { key: 'personas', label: 'Persona districts' },
  { key: 'edges', label: 'Connections' },
  { key: 'coverage', label: 'Coverage colors' },
]

export function FunctionalViewToggles() {
  const view = useStore((s) => s.funcView)
  const setView = useStore((s) => s.setFuncView)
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
