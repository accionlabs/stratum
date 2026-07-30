import { describe, it, expect } from 'vitest'
import { parseArch } from '../../src/core/parser'
import { resolveBlueprint, resolveVariables } from '../../src/core/resolve'
import { SOURCES } from './fixtures'

const shopBp = () => parseArch(SOURCES.shopflow).blueprints[0]

describe('resolve: variables', () => {
  it('seeds literals, applies overrides, evaluates formula chains', () => {
    const doc = parseArch(SOURCES.commerceCatalog)
    const tc = doc.catalog!.blueprints.find((b) => b.name === 'TransactionalCommerce')!
    // channels = 1 + has_mobile + has_partner_api; defaults has_mobile=1, has_partner_api=0
    const scope = resolveVariables(tc, {})
    expect(scope.channels).toBe(2)
    const scope2 = resolveVariables(tc, { has_partner_api: 1 })
    expect(scope2.channels).toBe(3)
  })
})

describe('resolve: shopflow active set', () => {
  it('has 14 active services under defaults', () => {
    const r = resolveBlueprint(shopBp(), {})
    expect(r.services).toHaveLength(14)
    expect(r.sync).toHaveLength(8)
    expect(r.events).toHaveLength(28)
  })

  it('drops all four gated services when knobs are off', () => {
    const r = resolveBlueprint(shopBp(), {
      has_returns: 0,
      has_loyalty: 0,
      has_mobile: 0,
      has_reporting: 0,
    })
    expect(r.services).toHaveLength(11)
    const names = r.services.map((s) => s.name)
    expect(names).not.toContain('ReturnSaga')
    expect(names).not.toContain('LoyaltyService')
    expect(names).not.toContain('MobileBFF')
    expect(names).not.toContain('ReportingService')
  })

  it('turning a knob back on re-adds its service', () => {
    const off = resolveBlueprint(shopBp(), { has_loyalty: 0 })
    const on = resolveBlueprint(shopBp(), { has_loyalty: 1 })
    expect(off.services.map((s) => s.name)).not.toContain('LoyaltyService')
    expect(on.services.map((s) => s.name)).toContain('LoyaltyService')
  })
})

describe('resolve: component expansion', () => {
  it('expands enabled use-component instances into concrete services', () => {
    const doc = parseArch(SOURCES.commerceCatalog)
    const tc = doc.catalog!.blueprints.find((b) => b.name === 'TransactionalCommerce')!
    // has_mobile default 1 -> MobileBFF expands; has_partner_api default 0 -> PartnerBFF dropped
    const r = resolveBlueprint(tc, {})
    const names = r.services.map((s) => s.name)
    expect(names).toContain('MobileBFF')
    expect(names).not.toContain('PartnerBFF')

    const withPartner = resolveBlueprint(tc, { has_partner_api: 1 })
    expect(withPartner.services.map((s) => s.name)).toContain('PartnerBFF')
  })
})
