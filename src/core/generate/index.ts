// Generator barrel + generateAll. All generators are pure and return in-memory
// FileArtifact values the Generate workspace previews and downloads as a zip.
import { conformanceReport } from '../conformance'
import type { Blueprint, FileArtifact, Policy, ResolvedModel } from '../types'
import { generateManifests } from './manifests'
import { generateContracts } from './contracts'
import { generateConformanceTests } from './conformanceTests'
import { generateBOM } from './bom'

export { generateManifests } from './manifests'
export { generateContracts } from './contracts'
export { generateConformanceTests } from './conformanceTests'
export { generateBOM } from './bom'

export type OutputKind = 'manifests' | 'contracts' | 'conformanceTests' | 'bom'

export function generateAll(
  resolved: ResolvedModel,
  bp: Blueprint,
  policies: Policy[],
): FileArtifact[] {
  const report = conformanceReport(resolved, policies)
  return [
    ...generateManifests(resolved, bp),
    ...generateContracts(resolved, bp),
    ...generateConformanceTests(resolved, policies),
    generateBOM(resolved, report),
  ]
}
