import { describe, it, expect } from 'vitest'
import { parseArch } from '../../src/core/parser'
import { rankBlueprints, scoreBlueprint } from '../../src/core/selection'
import { SOURCES } from './fixtures'

const catalog = () => parseArch(SOURCES.commerceCatalog).catalog!

describe('selection', () => {
  it('ranks TransactionalCommerce first for OurStore', () => {
    const ranked = rankBlueprints(catalog(), 'OurStore')
    expect(ranked).toHaveLength(3)
    expect(ranked[0].blueprint).toBe('TransactionalCommerce')
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score)
  })

  it('caps blueprints that fail the archetype match', () => {
    const cat = catalog()
    const ranked = rankBlueprints(cat, 'OurStore')
    const winner = ranked[0]
    // The two wrong-archetype blueprints are gated well below the winner.
    for (const r of ranked.slice(1)) {
      expect(r.score).toBeLessThan(winner.score * 0.6)
    }
  })

  it('gives the winning blueprint a strong absolute score and full breakdown', () => {
    const cat = catalog()
    const req = cat.requirements[0]
    const tc = cat.blueprints.find((b) => b.name === 'TransactionalCommerce')!
    const score = scoreBlueprint(tc, req, cat.dimensions)
    expect(score.score).toBeGreaterThan(0.9)
    // archetype covered
    expect(score.perDimension.archetype).toBe(1)
    // set coverage: OurStore needs web, mobile; envelope covers both
    expect(score.perDimension.channels).toBe(1)
    // count inside range (entities 5 in 3..10)
    expect(score.perDimension.entities).toBe(1)
  })

  it('re-ranks when the requirement archetype changes', () => {
    const cat = catalog()
    const req = cat.requirements[0]
    // flip archetype to workflow: ApprovalWorkflow should now win
    const workflowReq = {
      ...req,
      needs: req.needs.map((n) =>
        n.dimension === 'archetype' ? { ...n, value: { choice: 'workflow' } } : n,
      ),
    }
    const withDraft = { ...cat, requirements: [workflowReq] }
    const ranked = rankBlueprints(withDraft, req.name)
    expect(ranked[0].blueprint).toBe('ApprovalWorkflow')
  })
})
