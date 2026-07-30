import { describe, it, expect } from 'vitest'
import { evalExpr, evalFormula } from '../../src/core/formula'

describe('formula', () => {
  it('evaluates the four operators with precedence and parentheses', () => {
    expect(evalExpr('1 + 2 * 3', {})).toBe(7)
    expect(evalExpr('(1 + 2) * 3', {})).toBe(9)
    expect(evalExpr('10 - 4 - 2', {})).toBe(4)
    expect(evalExpr('12 / 3 / 2', {})).toBe(2)
    expect(evalExpr('-5 + 3', {})).toBe(-2)
  })

  it('resolves identifiers from scope and unknowns to zero', () => {
    expect(evalExpr('a + b', { a: 2, b: 3 })).toBe(5)
    expect(evalExpr('missing + 1', {})).toBe(1)
  })

  it('supports the pure functions', () => {
    expect(evalExpr('min(3, 7)', {})).toBe(3)
    expect(evalExpr('max(3, 7)', {})).toBe(7)
    expect(evalExpr('clamp(9, 0, 5)', {})).toBe(5) // clamp(x, lo, hi)
    expect(evalExpr('clamp(-2, 0, 5)', {})).toBe(0)
    expect(evalExpr('round(2.6)', {})).toBe(3)
    expect(evalExpr('floor(2.9)', {})).toBe(2)
    expect(evalExpr('ceil(2.1)', {})).toBe(3)
    expect(evalExpr('abs(-4)', {})).toBe(4)
  })

  it('unknown functions resolve to zero and never throws', () => {
    expect(evalExpr('bogus(1, 2)', {})).toBe(0)
    expect(evalExpr(')(*&^', {})).toBe(0)
    expect(evalExpr('', {})).toBe(0)
  })

  it('evaluates the branch-free selector idioms', () => {
    // 1 - min(1, abs(x - 3)) is 1 when x === 3, else 0
    const eq3 = (x: number) => evalExpr('1 - min(1, abs(x - 3))', { x })
    expect(eq3(3)).toBe(1)
    expect(eq3(2)).toBe(0)
    expect(eq3(5)).toBe(0)

    // mutually-exclusive variant pair from the catalog
    const orchestrated = (c: number) => evalExpr('min(1, checkout_style)', { checkout_style: c })
    const choreographed = (c: number) => evalExpr('1 - min(1, checkout_style)', { checkout_style: c })
    expect(orchestrated(1)).toBe(1)
    expect(choreographed(1)).toBe(0)
    expect(orchestrated(0)).toBe(0)
    expect(choreographed(0)).toBe(1)
  })

  it('evalFormula strips a leading =', () => {
    expect(evalFormula('= 1 + has_mobile', { has_mobile: 1 })).toBe(2)
    expect(evalFormula(3, {})).toBe(3)
  })
})
