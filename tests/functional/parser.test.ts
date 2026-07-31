import { describe, it, expect } from 'vitest'
import { parseFunctional } from '../../src/core/functional/parser'
import { childrenOf, type FuncNode } from '../../src/core/functional/types'
import shopflowFunc from '../../src/fixtures/shopflow.func?raw'

function allNodes(doc: ReturnType<typeof parseFunctional>): FuncNode[] {
  const out: FuncNode[] = []
  const walk = (n: FuncNode) => {
    out.push(n)
    for (const c of childrenOf(n)) walk(c)
  }
  for (const p of doc.personas) walk(p)
  return out
}

describe('functional parser', () => {
  const doc = parseFunctional(shopflowFunc)

  it('parses the header, description, and arch reference with no errors', () => {
    expect(doc.errors).toEqual([])
    expect(doc.name).toBe('ShopFlowRequirements')
    expect(doc.archRef).toBe('ShopFlow')
    expect(doc.description).toContain('storefront')
  })

  it('builds the five-level tree with the expected node counts', () => {
    const nodes = allNodes(doc)
    const count = (lvl: string) => nodes.filter((n) => n.level === lvl).length
    expect(count('persona')).toBe(3)
    expect(count('outcome')).toBe(5)
    expect(count('scenario')).toBe(5)
    expect(count('step')).toBe(6)
    expect(count('action')).toBe(0)
  })

  it('captures persona role and outcome goal labels', () => {
    const shopper = doc.personas.find((p) => p.name === 'Shopper')!
    expect(shopper.role).toBe('a customer browsing and buying')
    const place = shopper.outcomes.find((o) => o.name === 'PlaceAnOrder')!
    expect(place.goal).toBe('buy the items in my cart')
  })

  it('parses realizedBy targets, defaulting bare names to services', () => {
    const nodes = allNodes(doc)
    const pay = nodes.find((n) => n.name === 'PayForOrder')!
    expect(pay.realizedBy).toEqual([
      { kind: 'service', name: 'PaymentGateway' },
      { kind: 'event', name: 'PaymentCaptured' },
    ])
    const find = nodes.find((n) => n.name === 'FindProduct')!
    expect(find.realizedBy).toEqual([
      { kind: 'service', name: 'ProductService' },
      { kind: 'service', name: 'SearchService' },
    ])
  })

  it('supports mapping at the outcome level (encapsulation)', () => {
    const nodes = allNodes(doc)
    const track = nodes.find((n) => n.name === 'TrackShipment')!
    expect(track.level).toBe('outcome')
    expect(track.realizedBy).toEqual([{ kind: 'service', name: 'ShippingProvider' }])
    // its descendant step carries no mapping of its own
    const open = nodes.find((n) => n.name === 'OpenOrder')!
    expect(open.realizedBy).toEqual([])
  })

  it('assigns each node a root-to-node path id', () => {
    const nodes = allNodes(doc)
    const file = nodes.find((n) => n.name === 'FileReturn')!
    expect(file.path).toEqual(['ReturningCustomer', 'RequestAReturn', 'StartReturn', 'FileReturn'])
  })

  it('returns an error (never throws) when there is no functional block', () => {
    const empty = parseFunctional('just some text')
    expect(empty.personas).toEqual([])
    expect(empty.errors.length).toBeGreaterThan(0)
  })
})
