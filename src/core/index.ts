// Public core API barrel. Framework-agnostic: no React or three.js imports.
export * from './types'
export { tokenize } from './lexer'
export { parseArch } from './parser'
export { evalExpr, evalFormula } from './formula'
export {
  resolveScope,
  resolveVariables,
  isActive,
  resolveBlueprint,
} from './resolve'
export {
  layerOf,
  verdictFor,
  findContextCycles,
  conformanceReport,
} from './conformance'
export { layout } from './layout'
export * from './encoding'
export { scoreBlueprint, rankBlueprints } from './selection'
export {
  generateManifests,
  generateContracts,
  generateConformanceTests,
  generateBOM,
  generateAll,
  type OutputKind,
} from './generate'
