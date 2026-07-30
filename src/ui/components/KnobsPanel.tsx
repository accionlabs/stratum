import { useStore } from '../../state/store'
import { selectBlueprint } from '../../state/selectors'
import type { Blueprint, Knob } from '../../core/types'

// The value a knob currently holds: an override if set, else the blueprint's
// literal default, else 0.
function currentValue(bp: Blueprint, target: string, overrides: Record<string, number>): number {
  if (target in overrides) return overrides[target]
  const v = bp.variables[target]
  if (v && 'lit' in v) return v.lit
  return 0
}

// Derive simple on/off toggles from a blueprint's zero-or-one variables when it
// declares no configurator.
function derivedKnobs(bp: Blueprint): Knob[] {
  return Object.entries(bp.variables)
    .filter(([, v]) => 'lit' in v && (v.lit === 0 || v.lit === 1))
    .map(([name]) => ({ target: name, control: 'toggle' as const, label: name }))
}

export function KnobsPanel() {
  const bp = useStore(selectBlueprint)
  const overrides = useStore((s) => s.overrides)
  const setOverride = useStore((s) => s.setOverride)

  if (!bp) return null
  const knobs = bp.configurator.length > 0 ? bp.configurator : derivedKnobs(bp)

  if (knobs.length === 0) {
    return (
      <p className="text-xs text-studio-muted">
        This blueprint exposes no functional knobs.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {knobs.map((knob) => {
        const value = currentValue(bp, knob.target, overrides)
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
                <span className="w-8 text-right text-xs tabular-nums text-studio-muted">
                  {value}
                </span>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
