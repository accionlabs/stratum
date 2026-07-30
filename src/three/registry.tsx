// Service-kind registry: the extension point that binds each kind to its 3D
// glyph. Adding a kind or swapping a procedural glyph for a GLB is a single
// entry here. This lives in three/ (not core/) so core stays React-free.
import type { FC } from 'react'
import type { Layer, ServiceKind } from '../core/types'
import { KIND_COLOR, KIND_LAYER } from '../core/encoding'
import type { GlyphProps } from './glyphs/glyph'
import { EntityGlyph } from './glyphs/EntityGlyph'
import { WorkflowGlyph } from './glyphs/WorkflowGlyph'
import { IntegrationGlyph } from './glyphs/IntegrationGlyph'
import { ExperienceGlyph } from './glyphs/ExperienceGlyph'
import { PlatformGlyph } from './glyphs/PlatformGlyph'

export interface KindDefinition {
  kind: ServiceKind
  layer: Layer
  color: number
  label: string
  Glyph: FC<GlyphProps>
  modelUrl?: string // optional GLB override (unused for now)
}

export const kindRegistry: Record<ServiceKind, KindDefinition> = {
  entity: { kind: 'entity', layer: KIND_LAYER.entity, color: KIND_COLOR.entity, label: 'Entity', Glyph: EntityGlyph },
  workflow: { kind: 'workflow', layer: KIND_LAYER.workflow, color: KIND_COLOR.workflow, label: 'Workflow', Glyph: WorkflowGlyph },
  integration: { kind: 'integration', layer: KIND_LAYER.integration, color: KIND_COLOR.integration, label: 'Integration', Glyph: IntegrationGlyph },
  experience: { kind: 'experience', layer: KIND_LAYER.experience, color: KIND_COLOR.experience, label: 'Experience', Glyph: ExperienceGlyph },
  platform: { kind: 'platform', layer: KIND_LAYER.platform, color: KIND_COLOR.platform, label: 'Platform', Glyph: PlatformGlyph },
}
