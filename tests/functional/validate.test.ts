import { describe, it, expect } from 'vitest'
import { parseFunctional } from '../../src/core/functional/parser'
import { validateFunctional } from '../../src/core/functional/validate'
import shopflowFunc from '../../src/fixtures/shopflow.func?raw'

describe('functional validation', () => {
  it('passes the bundled example clean (no findings)', () => {
    const findings = validateFunctional(parseFunctional(shopflowFunc))
    expect(findings).toEqual([])
  })

  it('flags a scenario/step/action missing its required description', () => {
    const src = `functional X {
      persona Shopper "buyer" {
        outcome Buy "buy things" {
          scenario Checkout {
            step SubmitOrder { realizedBy OrderService }
          }
        }
      }
    }`
    const findings = validateFunctional(parseFunctional(src))
    const rules = findings.filter((f) => f.rule === 'missing-description')
    // scenario Checkout and step SubmitOrder both lack a description
    expect(rules.map((f) => f.path.at(-1)).sort()).toEqual(['Checkout', 'SubmitOrder'])
    expect(rules.every((f) => f.severity === 'error')).toBe(true)
  })

  it('warns when a persona is named after a technical role', () => {
    const src = `functional X {
      persona BackendService "nope" {
        outcome Buy "buy things" {
          scenario S { description "d" step T { description "d" } }
        }
      }
    }`
    const findings = validateFunctional(parseFunctional(src))
    expect(findings.some((f) => f.rule === 'persona-name-discipline' && f.severity === 'warn')).toBe(true)
  })

  it('does not flag the literal System persona', () => {
    const src = `functional X {
      persona System "internal" {
        outcome Notify "keep users informed" {
          scenario S { description "d" step T { description "d" } }
        }
      }
    }`
    const findings = validateFunctional(parseFunctional(src))
    expect(findings.some((f) => f.rule === 'persona-name-discipline')).toBe(false)
  })

  it('warns when an outcome is phrased technically', () => {
    const src = `functional X {
      persona Shopper "buyer" {
        outcome HandleRequest "nope" {
          scenario S { description "d" step T { description "d" } }
        }
      }
    }`
    const findings = validateFunctional(parseFunctional(src))
    expect(findings.some((f) => f.rule === 'outcome-name-discipline')).toBe(true)
  })

  it('flags duplicate sibling names', () => {
    const src = `functional X {
      persona Shopper "buyer" {
        outcome Buy "buy things" {
          scenario S { description "d" step T { description "d" } }
        }
        outcome Buy "dup" {
          scenario S2 { description "d" step T2 { description "d" } }
        }
      }
    }`
    const findings = validateFunctional(parseFunctional(src))
    expect(findings.some((f) => f.rule === 'duplicate-name' && f.severity === 'error')).toBe(true)
  })
})
