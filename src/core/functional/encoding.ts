// Encoding tables for the functional ontology's 3D view. Pure data (no React,
// no three.js), mirroring core/encoding.ts.
import { DOMAIN_PALETTE } from '../encoding'
import type { FuncLevel } from './types'
import type { CoverageStatus } from './coverage'

// Vertical tier per level: Persona (the why) highest, Action (atomic) lowest,
// so the Action tier is the natural interface toward the architecture below.
export const FUNC_TIER: Record<FuncLevel, number> = {
  action: 0,
  step: 1,
  scenario: 2,
  outcome: 3,
  persona: 4,
}

export const FUNC_TIER_ORDER: FuncLevel[] = ['action', 'step', 'scenario', 'outcome', 'persona']

// Base tint per level, used when no coverage overlay is active. Shape (glyph)
// carries the level so color is never the only signal.
export const FUNC_LEVEL_COLOR: Record<FuncLevel, number> = {
  persona: 0xb98cff,
  outcome: 0x59c2ff,
  scenario: 0x7ee0c0,
  step: 0x8fd14f,
  action: 0x8a94a6,
}

// Coverage overlay colors.
export const COVERAGE_COLOR: Record<CoverageStatus, number> = {
  covered: 0x46c68a,
  partial: 0xf2a33c,
  uncovered: 0xff5468,
}

// Glyph id per level (for the legend).
export const FUNC_GLYPH: Record<FuncLevel, string> = {
  persona: 'marker',
  outcome: 'beacon',
  scenario: 'card',
  step: 'block',
  action: 'node',
}

export const FUNC_PALETTE = DOMAIN_PALETTE
