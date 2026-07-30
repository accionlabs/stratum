// Radial polar layout. Ported from the prototype `layoutModel`.
//
// Domains (distinct contexts) become angular sectors around the central axis.
// Within a domain, services fan along the ring ordered by layer. Height encodes
// the layer via tierY. The radius auto-sizes so the busiest domain's fan fits
// its sector with a gap; the vertical gap is proportional to the radius. Pure
// math, deterministic for fixed input.
import { DOMAIN_PALETTE } from './encoding'
import { layerOf } from './conformance'
import type { Layer, LayoutResult, ResolvedModel, Vec3 } from './types'

// Building footprint constants (width, depth, height).
const RW = 6
const RH = 4

export function layout(resolved: ResolvedModel): LayoutResult {
  const active = resolved.services

  const byCtx: Record<string, typeof active> = {}
  for (const s of active) (byCtx[s.context] ??= []).push(s)
  const domains = Object.keys(byCtx).sort()

  const n = domains.length
  const sector = (2 * Math.PI) / Math.max(n, 1)
  let maxK = 1
  for (const c of domains) maxK = Math.max(maxK, byCtx[c].length)

  const spacing = RW + 5
  const fill = 0.66
  const R = Math.max(50, ((maxK - 1) * spacing) / (sector * fill))

  const gap = Math.max(26, R * 0.4)
  const tierY: Record<number, number> = {}
  for (const L of [0, 1, 2, 3] as Layer[]) tierY[L] = L * gap

  const angStep = spacing / R

  const positions: Record<string, Vec3> = {}
  const angles: Record<string, number> = {}
  const domainColor: Record<string, number> = {}
  const present = new Set<Layer>()

  domains.forEach((ctx, i) => {
    const dAng = (i / n) * 2 * Math.PI - Math.PI / 2
    domainColor[ctx] = DOMAIN_PALETTE[i % DOMAIN_PALETTE.length]

    const svs = byCtx[ctx]
      .slice()
      .sort(
        (a, b) =>
          layerOf(a.kind) - layerOf(b.kind) || (a.name < b.name ? -1 : 1),
      )
    const k = svs.length
    svs.forEach((s, j) => {
      const ang = dAng + (j - (k - 1) / 2) * angStep
      const L = layerOf(s.kind)
      present.add(L)
      positions[s.name] = {
        x: Math.cos(ang) * R,
        y: tierY[L] + RH / 2,
        z: Math.sin(ang) * R,
      }
      // Outward-facing rotation about Y (ready to apply as rotation.y).
      angles[s.name] = Math.PI / 2 - ang
    })
  })

  const presentLayers = [...present].sort((a, b) => a - b)
  const maxRadius = R + RW + 12
  const planeSize = 2 * (maxRadius + 14)

  return {
    positions,
    angles,
    domains,
    domainColor,
    tierY,
    presentLayers,
    radius: R,
    maxRadius,
    planeSize,
  }
}
