import { describe, it, expect } from 'vitest'
import { parseArch } from '../../src/core/parser'
import { resolveBlueprint } from '../../src/core/resolve'
import { parseFunctional } from '../../src/core/functional/parser'
import { coverage } from '../../src/core/functional/coverage'
import { SOURCES } from '../core/fixtures'
import shopflowFunc from '../../src/fixtures/shopflow.func?raw'

const bp = () => parseArch(SOURCES.shopflow).blueprints[0]
const func = () => parseFunctional(shopflowFunc)

function report(overrides: Record<string, number> = {}) {
  const blueprint = bp()
  const resolved = resolveBlueprint(blueprint, overrides)
  return coverage(func(), resolved, blueprint)
}

const nodeAt = (rep: ReturnType<typeof coverage>, path: string[]) => rep.nodes[path.join('/')]

describe('functional coverage: default knobs', () => {
  const rep = report()

  it('covers the step-mapped and encapsulation cases', () => {
    // step -> services present and active
    expect(nodeAt(rep, ['Shopper', 'PlaceAnOrder']).status).toBe('covered')
    // System notification outcome
    expect(nodeAt(rep, ['System', 'KeepCustomersInformed']).status).toBe('covered')
  })

  it('reports the intentional gap: TrackShipment maps to a missing service', () => {
    const track = nodeAt(rep, ['Shopper', 'TrackShipment'])
    expect(track.status).toBe('uncovered')
    expect(track.reason).toBe('target-missing')
    expect(rep.gaps.some((g) => g.path.at(-1) === 'TrackShipment')).toBe(true)
  })

  it('covers RequestAReturn while has_returns is on', () => {
    expect(nodeAt(rep, ['ReturningCustomer', 'RequestAReturn']).status).toBe('covered')
  })

  it('rolls a persona to partial when one of its outcomes is uncovered', () => {
    // Shopper has BrowseProducts + PlaceAnOrder (covered) and TrackShipment (uncovered)
    expect(nodeAt(rep, ['Shopper']).status).toBe('partial')
  })

  it('lists active services that realize no functional need as orphans', () => {
    // Not referenced by any realizedBy service target.
    expect(rep.orphans).toContain('InventoryService')
    expect(rep.orphans).toContain('AuditService')
    // referenced -> not an orphan
    expect(rep.orphans).not.toContain('OrderService')
    expect(rep.serviceRole['OrderService']).toBe('realizes')
    expect(rep.serviceRole['AuditService']).toBe('orphan')
  })

  it('emits one traceability row per scenario with its architecture targets', () => {
    expect(rep.matrix).toHaveLength(5)
    const checkout = rep.matrix.find((r) => r.scenario.at(-1) === 'Checkout')!
    const names = checkout.targets.map((t) => t.name)
    expect(names).toContain('OrderService')
    expect(names).toContain('PaymentGateway')
  })

  it('metrics count covered nodes per level', () => {
    expect(rep.metrics.persona.total).toBe(3)
    expect(rep.metrics.outcome.total).toBe(5)
    // PlaceAnOrder, BrowseProducts, KeepCustomersInformed, RequestAReturn covered; TrackShipment not
    expect(rep.metrics.outcome.covered).toBe(4)
  })
})

describe('functional coverage: parametric tie-in', () => {
  it('turning has_returns off live-uncovers RequestAReturn as target-inactive', () => {
    const on = report({ has_returns: 1 })
    const off = report({ has_returns: 0 })

    expect(nodeAt(on, ['ReturningCustomer', 'RequestAReturn']).status).toBe('covered')

    const ret = nodeAt(off, ['ReturningCustomer', 'RequestAReturn'])
    expect(ret.status).toBe('uncovered')
    expect(ret.reason).toBe('target-inactive') // declared but disabled by the knob

    // ReturnSaga is no longer active, so it is neither realizing nor an orphan.
    expect(off.serviceRole['ReturnSaga']).toBeUndefined()
    // and the gap surfaces with a knob-aware detail
    const gap = off.gaps.find((g) => g.path.at(-1) === 'RequestAReturn' || g.path.includes('RequestAReturn'))
    expect(gap).toBeDefined()
  })

  it('overall coverage drops when a knob disables a realizing service', () => {
    const on = report({ has_returns: 1 })
    const off = report({ has_returns: 0 })
    const pct = (r: ReturnType<typeof coverage>) => r.overall.coveredLeaves / r.overall.totalLeaves
    expect(pct(off)).toBeLessThan(pct(on))
  })
})
