// Guardrail validation for a functional model, mirroring the ontology's rules
// (Semantic Engineering method): required descriptions, persona/outcome name
// discipline, and duplicate detection. Returns findings with a severity; the
// parser stays lenient and never throws.
import {
  childrenOf,
  type FuncFinding,
  type FuncNode,
  type FunctionalDoc,
} from './types'

// Technical terms a Persona must not be named after (it is a domain role, or
// the literal `System`).
const TECHNICAL_PERSONA = [
  'service',
  'controller',
  'api',
  'backend',
  'frontend',
  'developer',
  'engineer',
  'database',
  'repository',
  'handler',
  'server',
  'client',
]

// A leading technical verb signals an Outcome phrased as implementation (the
// method's examples: "Handle API Request", "Process Database Queries"). Matched
// only as the FIRST word so ordinary user verbs (request, return) do not trip.
const TECHNICAL_OUTCOME_VERB = [
  'handle',
  'process',
  'persist',
  'invoke',
  'execute',
  'compute',
  'render',
]
// Technical nouns that read as implementation wherever they appear.
const TECHNICAL_OUTCOME_NOUN = ['api', 'database', 'endpoint', 'query']

const DESCRIPTION_REQUIRED = new Set(['scenario', 'step', 'action'])

function words(name: string): string {
  // split camelCase / snake / kebab into lowercase words for matching
  return name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]/g, ' ')
    .toLowerCase()
}

export function validateFunctional(doc: FunctionalDoc): FuncFinding[] {
  const findings: FuncFinding[] = []

  const visit = (node: FuncNode): void => {
    // required description on scenario/step/action
    if (
      DESCRIPTION_REQUIRED.has(node.level) &&
      (!node.description || node.description.trim() === '')
    ) {
      findings.push({
        rule: 'missing-description',
        severity: 'error',
        path: node.path,
        message: `${node.level} "${node.name}" must have a non-empty description`,
      })
    }

    if (node.level === 'persona') {
      const w = words(node.name)
      if (
        node.name !== 'System' &&
        TECHNICAL_PERSONA.some((t) => w.split(' ').includes(t))
      ) {
        findings.push({
          rule: 'persona-name-discipline',
          severity: 'warn',
          path: node.path,
          message: `persona "${node.name}" reads like a technical role; a persona is a domain role or the literal System`,
        })
      }
    }

    if (node.level === 'outcome') {
      const parts = words(node.name).split(' ')
      const first = parts[0]
      if (
        TECHNICAL_OUTCOME_VERB.includes(first) ||
        TECHNICAL_OUTCOME_NOUN.some((t) => parts.includes(t))
      ) {
        findings.push({
          rule: 'outcome-name-discipline',
          severity: 'warn',
          path: node.path,
          message: `outcome "${node.name}" reads technically; state it in the user's language`,
        })
      }
    }

    // duplicate sibling names
    const children = childrenOf(node)
    const seen = new Set<string>()
    for (const c of children) {
      if (seen.has(c.name)) {
        findings.push({
          rule: 'duplicate-name',
          severity: 'error',
          path: c.path,
          message: `duplicate ${c.level} name "${c.name}" under "${node.name}"`,
        })
      }
      seen.add(c.name)
    }

    for (const c of children) visit(c)
  }

  // top-level persona duplicate check + recursion
  const topSeen = new Set<string>()
  for (const p of doc.personas) {
    if (topSeen.has(p.name)) {
      findings.push({
        rule: 'duplicate-name',
        severity: 'error',
        path: p.path,
        message: `duplicate persona name "${p.name}"`,
      })
    }
    topSeen.add(p.name)
    visit(p)
  }

  return findings
}
