import { describe, it, expect } from 'vitest'
import { parseArch } from '../../src/core/parser'
import { resolveBlueprint } from '../../src/core/resolve'
import { layout } from '../../src/core/layout'
import { SOURCES } from './fixtures'

function layoutOf(src: string) {
  const bp = parseArch(src).blueprints[0]
  return layout(resolveBlueprint(bp, {}))
}

describe('layout', () => {
  it('is deterministic for fixed input', () => {
    const a = layoutOf(SOURCES.shopflow)
    const b = layoutOf(SOURCES.shopflow)
    expect(a).toEqual(b)
  })

  it('places every active service at a finite, unique position', () => {
    for (const src of [SOURCES.shopflow, SOURCES.ridehailing, SOURCES.streaming]) {
      const l = layoutOf(src)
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
    }
  })

  it('separates domains into distinct angular sectors', () => {
    const l = layoutOf(SOURCES.shopflow)
    // Each domain's mean angle around the axis should be distinct.
    const meanAngle: Record<string, number> = {}
    const bp = parseArch(SOURCES.shopflow).blueprints[0]
    const r = resolveBlueprint(bp, {})
    for (const domain of l.domains) {
      const svc = r.services.filter((s) => s.context === domain)
      const angs = svc.map((s) => Math.atan2(l.positions[s.name].z, l.positions[s.name].x))
      meanAngle[domain] = angs.reduce((a, b) => a + b, 0) / angs.length
    }
    const values = Object.values(meanAngle)
    const rounded = values.map((v) => v.toFixed(4))
    expect(new Set(rounded).size).toBe(values.length)
  })

  it('encodes layers as ascending tier heights', () => {
    const l = layoutOf(SOURCES.shopflow)
    expect(l.tierY[0]).toBeLessThan(l.tierY[1])
    expect(l.tierY[1]).toBeLessThan(l.tierY[2])
    expect(l.tierY[2]).toBeLessThan(l.tierY[3])
    expect(l.presentLayers.every((x) => x >= 0 && x <= 3)).toBe(true)
  })
})
