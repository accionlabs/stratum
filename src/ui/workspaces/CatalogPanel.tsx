import type { ReactNode } from 'react'
import { useStore } from '../../state/store'
import { selectRanking } from '../../state/selectors'
import type {
  Catalog,
  Coverage,
  Dimension,
  Fit,
  NeedValue,
  Requirement,
} from '../../core/types'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-studio-border bg-studio-panel p-3">
      <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-studio-muted uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

function coverageText(c: Coverage): string {
  if (c.type === 'count') return `${c.min}..${c.max}`
  if (c.type === 'flag') return c.value ? 'yes' : 'no'
  return c.options.join(', ')
}

function needValue(req: Requirement, dim: string): NeedValue | undefined {
  return req.needs.find((n) => n.dimension === dim)?.value
}

// Replace (or add) a single dimension's need, returning a fresh Requirement.
function withNeed(req: Requirement, dim: string, value: NeedValue): Requirement {
  const needs = req.needs.some((n) => n.dimension === dim)
    ? req.needs.map((n) => (n.dimension === dim ? { dimension: dim, value } : n))
    : [...req.needs, { dimension: dim, value }]
  return { ...req, needs }
}

function RequirementEditor({
  catalog,
  req,
  onChange,
}: {
  catalog: Catalog
  req: Requirement
  onChange: (r: Requirement) => void
}) {
  return (
    <div className="flex flex-col gap-3">
      {catalog.dimensions.map((dim: Dimension) => {
        const v = needValue(req, dim.name)
        return (
          <div key={dim.name} className="flex flex-col gap-1">
            <label className="text-xs font-medium text-studio-ink">{dim.name}</label>

            {dim.kind === 'choice' && (
              <select
                className="rounded border border-studio-border bg-studio-panel2 px-2 py-1 text-xs text-studio-ink"
                value={v && 'choice' in v ? v.choice : ''}
                onChange={(e) => onChange(withNeed(req, dim.name, { choice: e.target.value }))}
              >
                <option value="">(any)</option>
                {(dim.values ?? []).map((val) => (
                  <option key={val} value={val}>
                    {val}
                  </option>
                ))}
              </select>
            )}

            {dim.kind === 'count' && (
              <input
                type="number"
                min={dim.min ?? 0}
                max={dim.max ?? 100}
                className="rounded border border-studio-border bg-studio-panel2 px-2 py-1 text-xs text-studio-ink"
                value={v && 'count' in v ? v.count : 0}
                onChange={(e) => onChange(withNeed(req, dim.name, { count: Number(e.target.value) }))}
              />
            )}

            {dim.kind === 'flag' && (
              <input
                type="checkbox"
                className="h-4 w-4 accent-studio-accent"
                checked={v && 'flag' in v ? v.flag : false}
                onChange={(e) => onChange(withNeed(req, dim.name, { flag: e.target.checked }))}
              />
            )}

            {dim.kind === 'set' && (
              <div className="flex flex-wrap gap-2">
                {(dim.values ?? []).map((val) => {
                  const members = v && 'members' in v ? v.members : []
                  const on = members.includes(val)
                  return (
                    <label key={val} className="flex items-center gap-1 text-[11px] text-studio-muted">
                      <input
                        type="checkbox"
                        className="h-3 w-3 accent-studio-accent"
                        checked={on}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...members, val]
                            : members.filter((m) => m !== val)
                          onChange(withNeed(req, dim.name, { members: next }))
                        }}
                      />
                      {val}
                    </label>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function CatalogPanel() {
  const doc = useStore((s) => s.document)
  const req = useStore((s) => s.requirementDraft)
  const setRequirement = useStore((s) => s.setRequirement)
  const activeBlueprint = useStore((s) => s.activeBlueprint)
  const setActive = useStore((s) => s.setActiveBlueprint)
  const setActivity = useStore((s) => s.setActivity)
  const setActiveLayer = useStore((s) => s.setActiveLayer)
  const ranking = useStore(selectRanking)

  if (!doc || doc.root !== 'catalog' || !doc.catalog) {
    return (
      <div className="grid h-full place-items-center text-sm text-studio-muted">
        Load a catalog model (e.g. CommerceSuite) to compare blueprints.
      </div>
    )
  }
  const catalog = doc.catalog
  const bestFit = ranking?.[0]?.blueprint

  return (
    <div className="grid h-full min-h-0 grid-cols-2 gap-4 overflow-auto p-4">
      <div className="flex flex-col gap-4">
        {req && (
          <Section title="Requirement">
            <RequirementEditor catalog={catalog} req={req} onChange={setRequirement} />
          </Section>
        )}

        <Section title="Best-fit ranking">
          {!ranking || ranking.length === 0 ? (
            <p className="text-xs text-studio-muted">No requirement to rank against.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {ranking.map((r) => (
                <li
                  key={r.blueprint}
                  className={`rounded border p-2 ${
                    r.blueprint === bestFit
                      ? 'border-studio-good bg-studio-good/10'
                      : 'border-studio-border'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      className={`text-sm font-semibold ${
                        r.blueprint === activeBlueprint ? 'text-studio-accent' : 'text-studio-ink'
                      }`}
                      onClick={() => {
                        setActive(r.blueprint)
                        setActivity('visualize')
                        setActiveLayer('architecture')
                      }}
                    >
                      {r.blueprint}
                      {r.blueprint === bestFit && (
                        <span className="ml-2 text-[10px] text-studio-good">BEST FIT</span>
                      )}
                    </button>
                    <span className="text-sm font-semibold tabular-nums text-studio-ink">
                      {Math.round(r.score * 100)}%
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {Object.entries(r.perDimension).map(([dim, s]) => (
                      <span
                        key={dim}
                        className="rounded bg-studio-panel2 px-1.5 py-0.5 text-[10px] text-studio-muted"
                        title={`${dim}: ${Math.round(s * 100)}%`}
                      >
                        {dim} {Math.round(s * 100)}%
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[11px] text-studio-muted">
            Selecting a blueprint sets it active for Explore and Generate.
          </p>
        </Section>
      </div>

      <div className="flex flex-col gap-4">
        <Section title="Dimensions">
          <ul className="flex flex-col gap-1.5 text-xs">
            {catalog.dimensions.map((d) => (
              <li key={d.name} className="flex items-baseline justify-between gap-2">
                <span className="text-studio-ink">{d.name}</span>
                <span className="text-studio-muted">
                  {d.kind}
                  {d.values ? ` · ${d.values.join(', ')}` : ''}
                  {d.min !== undefined ? ` · ${d.min}..${d.max}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Blueprint envelopes">
          <div className="flex flex-col gap-3">
            {catalog.blueprints.map((bp) => (
              <div key={bp.name}>
                <div className="mb-1 text-sm font-semibold text-studio-ink">{bp.name}</div>
                <ul className="flex flex-col gap-0.5 text-[11px]">
                  {bp.envelope.map((f: Fit) => (
                    <li key={f.dimension} className="flex justify-between gap-2">
                      <span className="text-studio-muted">{f.dimension}</span>
                      <span className="text-studio-ink">{coverageText(f.coverage)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  )
}
