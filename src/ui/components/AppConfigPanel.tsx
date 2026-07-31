import { useStore } from '../../state/store'
import type { Knob, VarValue } from '../../core/types'

// The current value of a knob: an override if set, else the configuration's
// literal default, else 0.
function currentValue(
  target: string,
  vars: Record<string, VarValue>,
  overrides: Record<string, number>,
): number {
  if (target in overrides) return overrides[target]
  const v = vars[target]
  if (v && 'lit' in v) return v.lit
  return 0
}

// The application-level configuration: the shared knobs that reshape every
// sub-model (architecture services, functional requirements, ...).
export function AppConfigPanel() {
  const knobs = useStore((s) => s.configurator)
  const vars = useStore((s) => s.configVariables)
  const overrides = useStore((s) => s.overrides)
  const setOverride = useStore((s) => s.setOverride)

  if (knobs.length === 0) {
    return <p className="text-xs text-studio-muted">This application defines no configuration.</p>
  }

  return (
    <div className="flex flex-col gap-3">
      {knobs.map((knob: Knob) => {
        const value = currentValue(knob.target, vars, overrides)
        return (
          <div key={knob.target} className="flex flex-col gap-1">
            <label className="flex items-center justify-between gap-2 text-xs text-studio-ink">
              <span>{knob.label}</span>
              {knob.control === 'toggle' && (
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-studio-accent"
                  checked={value !== 0}
                  onChange={(e) => setOverride(knob.target, e.target.checked ? 1 : 0)}
                />
              )}
            </label>

            {knob.control === 'select' && (
              <select
                className="rounded border border-studio-border bg-studio-panel2 px-2 py-1 text-xs text-studio-ink"
                value={value}
                onChange={(e) => setOverride(knob.target, Number(e.target.value))}
              >
                {(knob.options ?? []).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            )}

            {(knob.control === 'slider' || knob.control === 'number') && (
              <div className="flex items-center gap-2">
                <input
                  type={knob.control === 'slider' ? 'range' : 'number'}
                  className="flex-1 accent-studio-accent"
                  min={knob.min ?? 0}
                  max={knob.max ?? 10}
                  step={knob.step ?? 1}
                  value={value}
                  onChange={(e) => setOverride(knob.target, Number(e.target.value))}
                />
                <span className="w-8 text-right text-xs tabular-nums text-studio-muted">{value}</span>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
