// Kubernetes manifest generator: one Deployment and one Service per active
// service, namespaced by its deployment unit (or its context).
import { evalFormula } from '../formula'
import type { Blueprint, DeploymentUnit, FileArtifact, ResolvedModel, Service } from '../types'

function unitFor(bp: Blueprint, name: string): DeploymentUnit | undefined {
  return bp.deployment?.find((u) => u.service === name)
}

function replicasOf(unit: DeploymentUnit | undefined, scope: Record<string, number>): number {
  if (!unit || unit.replicas === undefined) return 1
  if (typeof unit.replicas === 'number') return Math.max(1, unit.replicas)
  return Math.max(1, Math.round(evalFormula(unit.replicas, scope)))
}

function namespaceOf(svc: Service, unit: DeploymentUnit | undefined): string {
  return (unit?.namespace ?? svc.context).toLowerCase()
}

function manifestFor(svc: Service, ns: string, replicas: number): string {
  const app = svc.name
  return `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${app}
  namespace: ${ns}
  labels:
    app: ${app}
    kind: ${svc.kind}
spec:
  replicas: ${replicas}
  selector:
    matchLabels:
      app: ${app}
  template:
    metadata:
      labels:
        app: ${app}
        kind: ${svc.kind}
    spec:
      containers:
        - name: ${app}
          image: ${app}:latest
          ports:
            - containerPort: 8080
---
apiVersion: v1
kind: Service
metadata:
  name: ${app}
  namespace: ${ns}
spec:
  selector:
    app: ${app}
  ports:
    - port: 80
      targetPort: 8080
`
}

export function generateManifests(resolved: ResolvedModel, bp: Blueprint): FileArtifact[] {
  return [...resolved.services]
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .map((svc) => {
      const unit = unitFor(bp, svc.name)
      const ns = namespaceOf(svc, unit)
      const replicas = replicasOf(unit, resolved.scope)
      return {
        path: `manifests/${ns}/${svc.name}.yaml`,
        language: 'yaml',
        content: manifestFor(svc, ns, replicas),
      }
    })
}
