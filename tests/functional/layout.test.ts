import { describe, it, expect } from 'vitest'
import { parseFunctional } from '../../src/core/functional/parser'
import { functionalLayout } from '../../src/core/functional/layout'
import shopflowFunc from '../../src/fixtures/shopflow.func?raw'

const layoutOf = () => functionalLayout(parseFunctional(shopflowFunc))

describe('functional layout', () => {
  it('is deterministic for fixed input', () => {
    expect(layoutOf()).toEqual(layoutOf())
  })

  it('places every node at a finite, unique position', () => {
    const l = layoutOf()
    const keys = Object.keys(l.positions)
    expect(keys.length).toBeGreaterThan(0)
    const seen = new Set<string>()
    for (const k of keys) {
      const p = l.positions[k]
      expect(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)).toBe(true)
      const sig = `${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}`
      expect(seen.has(sig)).toBe(false)
      seen.add(sig)
    }
  })

  it('separates personas into distinct angular sectors', () => {
    const l = layoutOf()
    // persona nodes are the roots; their angles should be distinct
    const personaKeys = l.personas
    const angs = personaKeys.map((name) => {
      const p = l.positions[name]
      return Math.atan2(p.z, p.x).toFixed(4)
    })
    expect(new Set(angs).size).toBe(personaKeys.length)
  })

  it('encodes levels as ascending tier heights (action lowest, persona highest)', () => {
    const l = layoutOf()
    expect(l.tierY[0]).toBeLessThan(l.tierY[1])
    expect(l.tierY[3]).toBeLessThan(l.tierY[4])
    // a persona node sits above its outcome node
    const shopperY = l.positions['Shopper'].y
    const outcomeY = l.positions['Shopper/PlaceAnOrder'].y
    expect(shopperY).toBeGreaterThan(outcomeY)
  })

  it('emits a parent->child edge for every non-root node', () => {
    const l = layoutOf()
    const nodeCount = Object.keys(l.positions).length
    // every node except the personas has exactly one incoming edge
    expect(l.edges.length).toBe(nodeCount - l.personas.length)
    for (const e of l.edges) {
      expect(l.positions[e.from]).toBeDefined()
      expect(l.positions[e.to]).toBeDefined()
    }
  })
})
