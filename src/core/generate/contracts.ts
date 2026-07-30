// Contract stub generator: an OpenAPI stub per service that exposes an api, and
// an AsyncAPI stub per channel.
import type { Blueprint, FileArtifact, ResolvedModel, Service } from '../types'

function openApiFor(svc: Service): string {
  const scope = svc.api?.scope ?? 'internal'
  return `openapi: 3.0.3
info:
  title: ${svc.name} API
  version: 0.1.0
  description: ${scope} ${svc.api?.style ?? 'rest'} API for the ${svc.kind} service ${svc.name}.
paths:
  /${svc.name.toLowerCase()}:
    get:
      summary: Placeholder operation for ${svc.name}
      responses:
        '200':
          description: OK
`
}

function asyncApiFor(channel: Blueprint['channels'][number]): string {
  const channels = channel.events
    .map(
      (e) => `  ${e.name}:
    description: ${e.category} event
    subscribe:
      message:
        name: ${e.name}`,
    )
    .join('\n')
  return `asyncapi: 2.6.0
info:
  title: ${channel.name}
  version: 0.1.0
defaultContentType: application/json
channels:
${channels}
`
}

export function generateContracts(resolved: ResolvedModel, bp?: Blueprint): FileArtifact[] {
  const out: FileArtifact[] = []

  for (const svc of [...resolved.services].sort((a, b) => (a.name < b.name ? -1 : 1))) {
    if (!svc.api) continue
    out.push({
      path: `contracts/openapi/${svc.name}.yaml`,
      language: 'yaml',
      content: openApiFor(svc),
    })
  }

  if (bp) {
    for (const channel of [...bp.channels].sort((a, b) => (a.name < b.name ? -1 : 1))) {
      out.push({
        path: `contracts/asyncapi/${channel.name}.yaml`,
        language: 'yaml',
        content: asyncApiFor(channel),
      })
    }
  }

  return out
}
