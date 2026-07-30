import { describe, it, expect } from 'vitest'
import { parseArch } from '../../src/core/parser'
import { resolveBlueprint } from '../../src/core/resolve'
import {
  generateAll,
  generateBOM,
  generateConformanceTests,
  generateContracts,
  generateManifests,
} from '../../src/core/generate'
import { SOURCES } from './fixtures'

const shopBp = () => parseArch(SOURCES.shopflow).blueprints[0]

describe('generators', () => {
  it('emits one Deployment+Service manifest per active service', () => {
    const bp = shopBp()
    const resolved = resolveBlueprint(bp, {})
    const manifests = generateManifests(resolved, bp)
    expect(manifests).toHaveLength(resolved.services.length)
    for (const m of manifests) {
      expect(m.path.startsWith('manifests/')).toBe(true)
      expect(m.content).toContain('kind: Deployment')
      expect(m.content).toContain('kind: Service')
    }
  })

  it('locks the manifest output for a known service (golden)', () => {
    const bp = parseArch(SOURCES.commerceCatalog).catalog!.blueprints.find(
      (b) => b.name === 'TransactionalCommerce',
    )!
    const resolved = resolveBlueprint(bp, {})
    const manifests = generateManifests(resolved, bp)
    const order = manifests.find((m) => m.path.endsWith('OrderService.yaml'))!
    // OrderService replicas = "= 2 + channels", channels = 1 + has_mobile(1) + has_partner_api(0) = 2 -> 4
    expect(order.content).toContain('replicas: 4')
    expect(order.path).toBe('manifests/ordering/OrderService.yaml')
  })

  it('emits an OpenAPI stub per api service and an AsyncAPI stub per channel', () => {
    const bp = shopBp()
    const resolved = resolveBlueprint(bp, {})
    const contracts = generateContracts(resolved, bp)
    const openapi = contracts.filter((c) => c.path.includes('openapi'))
    const asyncapi = contracts.filter((c) => c.path.includes('asyncapi'))
    expect(openapi.length).toBe(resolved.services.filter((s) => s.api).length)
    expect(asyncapi.length).toBe(bp.channels.length)
    expect(asyncapi[0].content).toContain('asyncapi: 2.6.0')
  })

  it('emits one conformance test per enabled policy', () => {
    const bp = shopBp()
    const resolved = resolveBlueprint(bp, {})
    const tests = generateConformanceTests(resolved, bp.policies)
    const enabled = bp.policies.filter((p) => p.severity !== 'off').length
    expect(tests).toHaveLength(enabled)
    expect(tests.every((t) => t.path.endsWith('.test.ts'))).toBe(true)
  })

  it('BOM totals match the resolved model', () => {
    const bp = shopBp()
    const resolved = resolveBlueprint(bp, {})
    const bom = generateBOM(resolved)
    expect(bom.path).toBe('BOM.md')
    expect(bom.content).toContain(`| Services | ${resolved.services.length} |`)
    expect(bom.content).toContain(`| Sync calls | ${resolved.sync.length} |`)
    expect(bom.content).toContain(`| Event flows | ${resolved.events.length} |`)
  })

  it('generateAll bundles manifests, contracts, tests, and the BOM', () => {
    const bp = shopBp()
    const resolved = resolveBlueprint(bp, {})
    const all = generateAll(resolved, bp, bp.policies)
    expect(all.some((f) => f.path === 'BOM.md')).toBe(true)
    expect(all.filter((f) => f.path.startsWith('manifests/')).length).toBe(
      resolved.services.length,
    )
  })
})
