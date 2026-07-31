// Public barrel for the functional ontology DSL. Framework-agnostic.
export * from './types'
export { parseFunctional } from './parser'
export { validateFunctional } from './validate'
export {
  coverage,
  type CoverageReport,
  type NodeCoverage,
  type CoverageStatus,
  type CoverageReason,
  type Gap,
  type MatrixRow,
} from './coverage'
export { functionalLayout, type FunctionalLayoutResult, type FunctionalEdge } from './layout'
export * from './encoding'
