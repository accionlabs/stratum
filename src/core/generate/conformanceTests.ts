// Conformance test skeleton generator: one ts-arch / ArchUnitTS style test per
// enabled policy (severity other than 'off').
import type { FileArtifact, Policy, PolicyRule, ResolvedModel } from '../types'

const RULE_INTENT: Record<PolicyRule, string> = {
  'no-sync-between-entities': 'entity services must not call each other synchronously',
  'db-per-service': 'each service maps to exactly one datastore',
  'no-shared-db-without-justification': 'any shared store carries a recorded reason',
  'events-globally-unique': 'no two declared events share a name',
  'integration-isolates-externals': 'only integration services speak external protocols',
  'platform-no-business-deps': 'platform services do not depend on business services',
  'every-service-classified': 'every service has a kind',
  'async-by-default': 'synchronous calls are flagged for review',
  'external-api-needs-contract': 'every external API references a contract file',
  'workflow-owns-no-entity-data': 'sagas hold process state only',
  'experience-reads-only': 'BFFs own no durable data',
  'no-cyclic-context-dependencies': 'bounded contexts form a directed acyclic graph',
  'variable-within-declared-bounds': 'every knob sits inside its configurator bounds',
  'requirement-within-envelope': 'the requirement falls inside the selected envelope',
  'calls-must-flow-down': 'calls point down the layer gradient',
}

function testFor(rule: PolicyRule, severity: Policy['severity']): string {
  const camel = rule.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
  return `import { describe, it, expect } from 'vitest'
import { filesOfProject } from 'tsarch'

// Policy: ${rule} (${severity})
// Intent: ${RULE_INTENT[rule]}.
describe('${rule}', () => {
  it('${camel}', async () => {
    // TODO: map the code dependency graph and assert the rule.
    // This skeleton is generated from the .arch model's enabled policies.
    const rule = filesOfProject()
    expect(rule).toBeDefined()
  })
})
`
}

export function generateConformanceTests(
  _resolved: ResolvedModel,
  policies: Policy[],
): FileArtifact[] {
  return policies
    .filter((p) => p.severity !== 'off')
    .slice()
    .sort((a, b) => (a.rule < b.rule ? -1 : 1))
    .map((p) => ({
      path: `conformance/${p.rule}.test.ts`,
      language: 'typescript',
      content: testFor(p.rule, p.severity),
    }))
}
