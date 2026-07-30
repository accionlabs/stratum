import { describe, it, expect } from 'vitest'
import { parseArch } from '../../src/core/parser'
import { resolveBlueprint } from '../../src/core/resolve'
import { conformanceReport, verdictFor } from '../../src/core/conformance'
import { SOURCES } from './fixtures'

function report(src: string, overrides: Record<string, number> = {}) {
  const bp = parseArch(src).blueprints[0]
  const r = resolveBlueprint(bp, overrides)
  return conformanceReport(r, bp.policies)
}

describe('conformance', () => {
  it('LegacyBanking has exactly the two known violations', () => {
    const rep = report(SOURCES.legacybanking)
    expect(rep.findings).toHaveLength(2)
    expect(rep.pass).toBe(false)

    const rules = rep.findings.map((f) => `${f.from}->${f.to}:${f.rule}`).sort()
    expect(rules).toEqual([
      'AccountService->LedgerService:no-sync-between-entities',
      'ReportingService->AccountService:platform-no-business-deps',
    ])
  })

  it('the conforming examples produce no findings', () => {
    for (const src of [SOURCES.shopflow, SOURCES.ridehailing, SOURCES.streaming]) {
      const rep = report(src)
      expect(rep.findings).toEqual([])
      expect(rep.pass).toBe(true)
    }
  })

  it('verdictFor applies the rules in order', () => {
    const byName = {
      P: { name: 'P', kind: 'platform', context: 'Platform' },
      E1: { name: 'E1', kind: 'entity', context: 'A' },
      E2: { name: 'E2', kind: 'entity', context: 'B' },
      W: { name: 'W', kind: 'workflow', context: 'A' },
      X: { name: 'X', kind: 'experience', context: 'A' },
    } as never
    expect(verdictFor({ from: 'P', to: 'E1' }, byName)).toEqual({ ok: false, rule: 'platform-no-business-deps' })
    expect(verdictFor({ from: 'E1', to: 'E2' }, byName)).toEqual({ ok: false, rule: 'no-sync-between-entities' })
    // entity (layer 1) calling experience (layer 3) flows up
    expect(verdictFor({ from: 'E1', to: 'X' }, byName)).toEqual({ ok: false, rule: 'calls-must-flow-down' })
    // workflow (2) calling entity (1) flows down: legal
    expect(verdictFor({ from: 'W', to: 'E1' }, byName)).toEqual({ ok: true })
  })
})
