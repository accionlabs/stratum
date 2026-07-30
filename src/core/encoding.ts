// Central encoding tables: the single source of truth for the visual language.
// Values are ported from the prototype constants. This module is pure data
// (no React, no three.js); the React glyph registry lives in src/three/registry.
import type { Layer, ServiceKind } from './types'

// Service kind -> tier. platform 0, entity 1, integration 1, workflow 2, experience 3.
export const KIND_LAYER: Record<ServiceKind, Layer> = {
  platform: 0,
  entity: 1,
  integration: 1,
  workflow: 2,
  experience: 3,
}

// Service kind -> hex color (three.js number form).
export const KIND_COLOR: Record<ServiceKind, number> = {
  entity: 0x4c8dff,
  workflow: 0xf2a33c,
  integration: 0xe5544b,
  experience: 0x46c68a,
  platform: 0x8a94a6,
}

// Service kind -> the CSS variable name used by the 2D elevation and legend.
export const KIND_CSS: Record<ServiceKind, string> = {
  entity: '--entity',
  workflow: '--workflow',
  integration: '--integration',
  experience: '--experience',
  platform: '--platform',
}

// Service kind -> shape name (for the legend copy).
export const KIND_SHAPE: Record<ServiceKind, string> = {
  entity: 'data drum',
  workflow: 'process cog',
  integration: 'boundary gateway',
  experience: 'client screen',
  platform: 'foundation rack',
}

// Tier -> tint color and display name.
export const TIER_TINT: Record<Layer, number> = {
  0: 0x8a94a6,
  1: 0x4c8dff,
  2: 0xf2a33c,
  3: 0x46c68a,
}
export const TIER_NAME: Record<Layer, string> = {
  0: 'PLATFORM',
  1: 'ENTITY / INTEGRATION',
  2: 'WORKFLOW',
  3: 'EXPERIENCE',
}

// Round-robin palette assigned to bounded-context domains.
export const DOMAIN_PALETTE: number[] = [
  0x59c2ff, 0xb98cff, 0xff8ab0, 0xf0a15a, 0x7ee0c0, 0xe06c9a, 0x8fd14f,
  0x4dd0e1, 0xffd166, 0xa0a0ff,
]

export const ALL_KINDS: ServiceKind[] = [
  'entity',
  'workflow',
  'integration',
  'experience',
  'platform',
]

// Convert a three.js hex number to a CSS hex string.
export function hexToCss(hex: number): string {
  return '#' + hex.toString(16).padStart(6, '0')
}
