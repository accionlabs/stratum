import { describe, it, expect } from 'vitest'
import { parseArch } from '../../src/core/parser'
import { SOURCES } from './fixtures'

describe('parser: systems', () => {
  it('parses shopflow into a single system blueprint with no errors', () => {
    const doc = parseArch(SOURCES.shopflow)
    expect(doc.root).toBe('system')
    expect(doc.name).toBe('ShopFlow')
    expect(doc.errors).toEqual([])
    expect(doc.blueprints).toHaveLength(1)
    expect(doc.blueprints[0].services).toHaveLength(15)
  })

  it('preserves SyncCall via/for qualifiers', () => {
    const doc = parseArch(SOURCES.shopflow)
    const bff = doc.blueprints[0].services.find((s) => s.name === 'StorefrontBFF')!
    const toProduct = bff.calls.find((c) => c.to === 'ProductService')!
    expect(toProduct.purpose).toBe('query')
    const toOrder = bff.calls.find((c) => c.to === 'OrderService')!
    expect(toOrder.purpose).toBe('command')
  })

  it('tags platform services with the Platform context', () => {
    const doc = parseArch(SOURCES.shopflow)
    const identity = doc.blueprints[0].services.find((s) => s.name === 'IdentityService')!
    expect(identity.kind).toBe('platform')
    expect(identity.context).toBe('Platform')
  })

  it('records enabled expressions on gated services', () => {
    const doc = parseArch(SOURCES.shopflow)
    const returnSaga = doc.blueprints[0].services.find((s) => s.name === 'ReturnSaga')!
    expect(returnSaga.enabled).toBe('= has_returns')
  })

  it('parses every example without throwing or erroring', () => {
    for (const src of Object.values(SOURCES)) {
      const doc = parseArch(src)
      expect(doc.errors).toEqual([])
    }
  })
})

describe('parser: catalog', () => {
  const doc = parseArch(SOURCES.commerceCatalog)

  it('detects the catalog root and its parts', () => {
    expect(doc.root).toBe('catalog')
    expect(doc.name).toBe('CommerceSuite')
    expect(doc.catalog).toBeDefined()
    expect(doc.catalog!.blueprints).toHaveLength(3)
    expect(doc.catalog!.requirements).toHaveLength(1)
    expect(doc.catalog!.selections).toHaveLength(1)
  })

  it('parses all eight dimensions with their kinds and domains', () => {
    const dims = doc.catalog!.dimensions
    expect(dims).toHaveLength(8)
    const archetype = dims.find((d) => d.name === 'archetype')!
    expect(archetype.kind).toBe('choice')
    expect(archetype.values).toContain('transactional')
    const entities = dims.find((d) => d.name === 'entities')!
    expect(entities.kind).toBe('count')
    expect(entities.min).toBe(1)
    expect(entities.max).toBe(30)
    const channels = dims.find((d) => d.name === 'channels')!
    expect(channels.kind).toBe('set')
    const refCatalog = dims.find((d) => d.name === 'referenceCatalog')!
    expect(refCatalog.kind).toBe('flag')
  })

  it('parses each blueprint envelope as Fit coverage', () => {
    const tc = doc.catalog!.blueprints.find((b) => b.name === 'TransactionalCommerce')!
    expect(tc.envelope).toHaveLength(8)
    const archetypeFit = tc.envelope.find((f) => f.dimension === 'archetype')!
    expect(archetypeFit.coverage).toEqual({ type: 'options', options: ['transactional'] })
    const entitiesFit = tc.envelope.find((f) => f.dimension === 'entities')!
    expect(entitiesFit.coverage).toEqual({ type: 'count', min: 3, max: 10 })
    const refFit = tc.envelope.find((f) => f.dimension === 'referenceCatalog')!
    expect(refFit.coverage).toEqual({ type: 'flag', value: true })
  })

  it('captures component instances as gated use sites', () => {
    const tc = doc.catalog!.blueprints.find((b) => b.name === 'TransactionalCommerce')!
    expect(tc.componentInstances).toHaveLength(2)
    const mobile = tc.componentInstances.find((c) => c.alias === 'MobileBFF')!
    expect(mobile.ref).toBe('ChannelBff')
    expect(mobile.enabled).toBe('= has_mobile')
  })

  it('parses the requirement needs in every assignment form', () => {
    const req = doc.catalog!.requirements[0]
    const byDim = Object.fromEntries(req.needs.map((n) => [n.dimension, n.value]))
    expect(byDim.archetype).toEqual({ choice: 'transactional' })
    expect(byDim.entities).toEqual({ count: 5 })
    expect(byDim.channels).toEqual({ members: ['web', 'mobile'] })
    expect(byDim.referenceCatalog).toEqual({ flag: true })
  })

  it('parses the selection with candidates and overrides', () => {
    const sel = doc.catalog!.selections[0]
    expect(sel.requirement).toBe('OurStore')
    expect(sel.candidates).toEqual(['TransactionalCommerce', 'ContentPlatform', 'ApprovalWorkflow'])
    expect(sel.overrides.find((o) => o.variable === 'checkout_style')!.value).toBe(1)
  })
})
