import { describe, it, expect, beforeEach } from 'vitest'
import { useStore } from '../../src/state/store'
import {
  selectBlueprint,
  selectResolved,
  selectLayout,
  selectReport,
} from '../../src/state/selectors'
import { SOURCES } from '../core/fixtures'

const s = () => useStore.getState()

describe('store + selectors', () => {
  beforeEach(() => {
    s().setSource(SOURCES.shopflow)
  })

  it('parses the source and picks an active blueprint', () => {
    expect(s().document?.root).toBe('system')
    expect(s().activeBlueprint).toBe('ShopFlow')
    expect(selectBlueprint(s())?.name).toBe('ShopFlow')
  })

  it('drives the resolved -> layout -> report pipeline', () => {
    expect(selectResolved(s())?.services).toHaveLength(14)
    expect(Object.keys(selectLayout(s())!.positions)).toHaveLength(14)
    expect(selectReport(s())?.pass).toBe(true)
  })

  it('re-resolves when a knob override changes', () => {
    expect(selectResolved(s())!.services.map((x) => x.name)).not.toContain('LoyaltyService')
    s().setOverride('has_loyalty', 1)
    expect(selectResolved(s())!.services.map((x) => x.name)).toContain('LoyaltyService')
  })

  it('memoizes: identical state returns the same resolved reference', () => {
    const a = selectResolved(s())
    const b = selectResolved(s())
    expect(a).toBe(b)
    s().setOverride('has_loyalty', 1)
    const c = selectResolved(s())
    expect(c).not.toBe(a)
  })

  it('switching source to a catalog seeds the active blueprint and requirement draft', () => {
    s().setSource(SOURCES.commerceCatalog)
    expect(s().document?.root).toBe('catalog')
    expect(s().activeBlueprint).toBe('TransactionalCommerce')
    expect(s().requirementDraft?.name).toBe('OurStore')
  })

  it('keeps overrides across blueprint switches (config is application-level)', () => {
    s().setSource(SOURCES.commerceCatalog)
    s().setOverride('has_mobile', 0)
    expect(s().overrides.has_mobile).toBe(0)
    s().setActiveBlueprint('ContentPlatform')
    // application-level configuration persists across blueprint switches
    expect(s().overrides.has_mobile).toBe(0)
  })
})
