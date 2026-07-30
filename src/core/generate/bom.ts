// Service bill-of-materials generator: a markdown summary of the resolved model.
import { ALL_KINDS } from '../encoding'
import type { ConformanceReport, FileArtifact, ResolvedModel, ServiceKind } from '../types'

export function generateBOM(
  resolved: ResolvedModel,
  report?: ConformanceReport,
): FileArtifact {
  const byKind: Record<ServiceKind, number> = {
    entity: 0,
    workflow: 0,
    integration: 0,
    experience: 0,
    platform: 0,
  }
  for (const s of resolved.services) byKind[s.kind]++

  const domains = [...new Set(resolved.services.map((s) => s.context))].sort()
  const violations = report
    ? report.findings.filter((f) => f.severity === 'error').length + report.cycles.length
    : 0

  const kindRows = ALL_KINDS.map((k) => `| ${k} | ${byKind[k]} |`).join('\n')

  const content = `# Service Bill of Materials: ${resolved.blueprint}

## Totals

| Metric | Count |
|---|---|
| Services | ${resolved.services.length} |
| Domains | ${domains.length} |
| Sync calls | ${resolved.sync.length} |
| Event flows | ${resolved.events.length} |
| Violations | ${violations} |

## Services by kind

| Kind | Count |
|---|---|
${kindRows}

## Domains

${domains.map((d) => `- ${d}`).join('\n')}

## Services

${[...resolved.services]
  .sort((a, b) => (a.name < b.name ? -1 : 1))
  .map((s) => `- **${s.name}** (${s.kind}, ${s.context})`)
  .join('\n')}
`

  return { path: 'BOM.md', language: 'markdown', content }
}
