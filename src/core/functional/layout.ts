// Radial tree layout for the functional ontology. Mirrors core/layout.ts:
// personas are angular sectors around the central axis, the five levels are
// vertical tiers, and each subtree fans within its persona's sector with each
// parent centered over its descendant leaves. Pure math, deterministic.
import type { Vec3 } from '../types'
import { FUNC_PALETTE, FUNC_TIER } from './encoding'
import { childrenOf, type FuncLevel, type FuncNode, type FunctionalDoc } from './types'

export interface FunctionalEdge {
  from: string // parent path key
  to: string // child path key
}
export interface FunctionalLayoutResult {
  positions: Record<string, Vec3>
  angles: Record<string, number> // outward-facing rotation about Y
  levels: Record<string, FuncLevel> // path key -> level (for glyph selection)
  personas: string[]
  personaColor: Record<string, number>
  tierY: Record<number, number>
  presentTiers: number[]
  edges: FunctionalEdge[]
  radius: number
  maxRadius: number
  planeSize: number
}

const key = (path: string[]): string => path.join('/')

function collectLeaves(node: FuncNode, out: FuncNode[]): void {
  const children = childrenOf(node)
  if (children.length === 0) {
    out.push(node)
    return
  }
  for (const c of children) collectLeaves(c, out)
}

export function functionalLayout(doc: FunctionalDoc): FunctionalLayoutResult {
  const personas = doc.personas.map((p) => p.name)
  const n = personas.length
  const sector = (2 * Math.PI) / Math.max(n, 1)
  const fill = 0.7
  const spacing = 10

  // Radius sized so the persona with the most leaves fits its sector.
  let maxLeaves = 1
  for (const p of doc.personas) {
    const leaves: FuncNode[] = []
    collectLeaves(p, leaves)
    maxLeaves = Math.max(maxLeaves, leaves.length)
  }
  const R = Math.max(46, ((maxLeaves - 1) * spacing) / (sector * fill))

  const gap = Math.max(20, R * 0.28)
  const tierY: Record<number, number> = {}
  for (let t = 0; t <= 4; t++) tierY[t] = t * gap

  // Radius grows with depth: the persona sits near the central axis and each
  // deeper level fans further out, so a subtree cascades outward-and-down and
  // its parent -> child connections read as long, clear diagonals rather than a
  // vertical smear. tier 4 (persona) = innerR, tier 0 (action) = R.
  const innerR = Math.max(14, R * 0.34)
  const radiusForTier = (tier: number): number =>
    innerR + ((4 - tier) / 4) * (R - innerR)

  const positions: Record<string, Vec3> = {}
  const angles: Record<string, number> = {}
  const levels: Record<string, FuncLevel> = {}
  const personaColor: Record<string, number> = {}
  const edges: FunctionalEdge[] = []
  const present = new Set<number>()

  const angleByKey: Record<string, number> = {}

  doc.personas.forEach((persona, i) => {
    const dAng = (i / Math.max(n, 1)) * 2 * Math.PI - Math.PI / 2
    personaColor[persona.name] = FUNC_PALETTE[i % FUNC_PALETTE.length]

    // Assign each leaf an angle across the persona's sector.
    const leaves: FuncNode[] = []
    collectLeaves(persona, leaves)
    const k = leaves.length
    const angStep = k > 1 ? (sector * fill) / (k - 1) : 0
    leaves.forEach((leaf, j) => {
      angleByKey[key(leaf.path)] = dAng + (j - (k - 1) / 2) * angStep
    })

    // Internal nodes: centered over the mean of their descendant leaf angles.
    const assign = (node: FuncNode): number => {
      const children = childrenOf(node)
      let a: number
      if (children.length === 0) {
        a = angleByKey[key(node.path)]
      } else {
        const childAngles = children.map(assign)
        a = childAngles.reduce((x, y) => x + y, 0) / childAngles.length
        angleByKey[key(node.path)] = a
      }
      return a
    }
    assign(persona)

    // Place every node at radius R, tier height by level, angle as assigned.
    const place = (node: FuncNode): void => {
      const nk = key(node.path)
      const ang = angleByKey[nk]
      const tier = FUNC_TIER[node.level]
      const rad = radiusForTier(tier)
      present.add(tier)
      positions[nk] = { x: Math.cos(ang) * rad, y: tierY[tier], z: Math.sin(ang) * rad }
      angles[nk] = Math.PI / 2 - ang
      levels[nk] = node.level
      for (const c of childrenOf(node)) {
        edges.push({ from: nk, to: key(c.path) })
        place(c)
      }
    }
    place(persona)
  })

  const presentTiers = [...present].sort((a, b) => a - b)
  const maxRadius = R + 8
  const planeSize = 2 * (maxRadius + 12)

  return {
    positions,
    angles,
    levels,
    personas,
    personaColor,
    tierY,
    presentTiers,
    edges,
    radius: R,
    maxRadius,
    planeSize,
  }
}
