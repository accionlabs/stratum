// Bundled example .arch models, loaded as raw source strings.
import shopflow from './shopflow.arch?raw'
import ridehailing from './ridehailing.arch?raw'
import streaming from './streaming.arch?raw'
import legacybanking from './legacybanking.arch?raw'
import commerceCatalog from './commerce-catalog.arch?raw'

export interface ExampleModel {
  id: string
  label: string
  source: string
}

export const EXAMPLES: ExampleModel[] = [
  { id: 'shopflow', label: 'ShopFlow (commerce)', source: shopflow },
  { id: 'ridehailing', label: 'RideHailing', source: ridehailing },
  { id: 'streaming', label: 'StreamingPlatform', source: streaming },
  { id: 'legacybanking', label: 'LegacyBanking (has violations)', source: legacybanking },
  { id: 'commerce-catalog', label: 'CommerceSuite (catalog)', source: commerceCatalog },
]

export const DEFAULT_EXAMPLE = EXAMPLES[0]
